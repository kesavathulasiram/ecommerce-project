package ecommerce_backend.service;

import ecommerce_backend.dto.OrderItemResponse;
import ecommerce_backend.dto.OrderRequest;
import ecommerce_backend.dto.PriceQuote;
import ecommerce_backend.dto.OrderResponse;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.Cart;
import ecommerce_backend.model.Address;
import ecommerce_backend.model.Order;
import ecommerce_backend.model.OrderItem;
import ecommerce_backend.model.OrderStatusEvent;
import ecommerce_backend.model.Product;
import ecommerce_backend.model.ShippingAddress;
import ecommerce_backend.model.User;
import ecommerce_backend.repository.CartRepository;
import ecommerce_backend.repository.OrderItemRepository;
import ecommerce_backend.repository.OrderRepository;
import ecommerce_backend.repository.ProductRepository;
import ecommerce_backend.repository.UserRepository;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class OrderService {

    /** The only allowed status transitions. Anything else is rejected by the server. */
    private static final Map<String, Set<String>> FLOW = Map.of(
            Order.PENDING_PAYMENT, Set.of(Order.CANCELLED),
            Order.PLACED, Set.of(Order.SHIPPED, Order.CANCELLED),
            Order.SHIPPED, Set.of(Order.DELIVERED),
            Order.DELIVERED, Set.of(),
            Order.CANCELLED, Set.of()
    );

    private record Reservation(String productId, int quantity) {
    }

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final OrderItemRepository orderItemRepository;
    private final UserRepository userRepository;
    private final MongoTemplate mongoTemplate;
    private final AddressService addressService;
    private final CouponService couponService;
    private final PaymentService paymentService;
    private final RazorpayService razorpayService;
    private final NotificationService notifications;
    private final int returnWindowDays;
    private final double shippingFee;
    private final double freeShippingOver;
    private final long unpaidOrderMinutes;

    public OrderService(OrderRepository orderRepository,
                        CartRepository cartRepository,
                        ProductRepository productRepository,
                        OrderItemRepository orderItemRepository,
                        UserRepository userRepository,
                        MongoTemplate mongoTemplate,
                        AddressService addressService,
                        CouponService couponService,
                        PaymentService paymentService,
                        RazorpayService razorpayService,
                        NotificationService notifications,
                        @Value("${app.shop.return-window-days:7}") int returnWindowDays,
                        @Value("${app.shop.shipping-fee:0}") double shippingFee,
                        @Value("${app.shop.free-shipping-over:0}") double freeShippingOver,
                        @Value("${app.shop.unpaid-order-minutes:30}") long unpaidOrderMinutes) {
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
        this.orderItemRepository = orderItemRepository;
        this.userRepository = userRepository;
        this.mongoTemplate = mongoTemplate;
        this.addressService = addressService;
        this.couponService = couponService;
        this.paymentService = paymentService;
        this.razorpayService = razorpayService;
        this.notifications = notifications;
        this.returnWindowDays = returnWindowDays;
        this.shippingFee = shippingFee;
        this.freeShippingOver = freeShippingOver;
        this.unpaidOrderMinutes = unpaidOrderMinutes;
    }

    public int getReturnWindowDays() {
        return returnWindowDays;
    }

    /** Server-side price of the logged-in user's cart (optionally with a coupon). Nothing is saved. */
    public PriceQuote quote(String userId, String couponCode) {
        List<Cart> cartItems = cartRepository.findByUserId(userId);

        if (cartItems.isEmpty()) {
            throw ApiException.badRequest("Your cart is empty");
        }

        Map<String, Product> products = productRepository
                .findAllById(cartItems.stream().map(Cart::getProductId).toList())
                .stream().collect(Collectors.toMap(Product::getId, Function.identity()));

        return price(userId, cartItems, products, couponCode);
    }

    private PriceQuote price(String userId, List<Cart> cartItems, Map<String, Product> products, String couponCode) {
        BigDecimal subtotal = BigDecimal.ZERO;

        for (Cart cart : cartItems) {
            Product product = products.get(cart.getProductId());
            if (product == null || product.getPrice() == null) {
                throw ApiException.conflict("An item in your cart is no longer available. Please review your cart.");
            }
            subtotal = subtotal.add(BigDecimal.valueOf(product.getPrice()).multiply(BigDecimal.valueOf(cart.getQuantity())));
        }

        double sub = subtotal.setScale(2, RoundingMode.HALF_UP).doubleValue();

        double discount = 0;
        String code = null;
        String description = null;

        if (couponCode != null && !couponCode.isBlank()) {
            CouponService.Applied applied = couponService.evaluate(couponCode, sub, userId);
            discount = applied.discount();
            code = applied.coupon().getCode();
            description = applied.coupon().getDescription();
        }

        double shipping = (shippingFee > 0 && sub < freeShippingOver) ? shippingFee : 0;
        double total = BigDecimal.valueOf(sub).subtract(BigDecimal.valueOf(discount)).add(BigDecimal.valueOf(shipping))
                .max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP).doubleValue();

        return new PriceQuote(sub, discount, shipping, total, code, description);
    }

    /**
     * Creates an order from the logged-in user's CART. Prices, quantities, discount and total are all taken
     * from the database - the client only supplies delivery details, a coupon code and the payment method.
     * COD orders are PLACED at once. ONLINE orders wait in PENDING_PAYMENT (stock reserved) until the payment is verified.
     */
    public OrderResponse createOrder(String userId, OrderRequest request) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));

        List<Cart> cartItems = cartRepository.findByUserId(userId);

        if (cartItems.isEmpty()) {
            throw ApiException.badRequest("Your cart is empty");
        }

        boolean online = "ONLINE".equals(request.paymentMethod());

        if (online && !razorpayService.isConfigured()) {
            throw ApiException.unavailable("Online payment is not available right now. Please choose Cash on Delivery.");
        }

        ShippingAddress shipping = resolveAddress(userId, user, request);
        String phone = shipping != null ? shipping.phone() : request.phone();
        String addressText = shipping != null ? shipping.oneLine() : request.address().trim();

        Map<String, Product> products = productRepository
                .findAllById(cartItems.stream().map(Cart::getProductId).toList())
                .stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        // 1) Validate everything before touching stock
        for (Cart cart : cartItems) {
            Product product = products.get(cart.getProductId());

            if (product == null || product.getPrice() == null) {
                throw ApiException.conflict("An item in your cart is no longer available. Please review your cart.");
            }

            if (product.getStock() != null && product.getStock() < cart.getQuantity()) {
                throw ApiException.conflict(product.getStock() == 0
                        ? product.getName() + " is out of stock"
                        : "Only " + product.getStock() + " of " + product.getName() + " left in stock");
            }
        }

        PriceQuote quote = price(userId, cartItems, products, request.couponCode());

        if (online && quote.total() < 1) {
            throw ApiException.badRequest("Online payment needs an order total of at least Rs. 1. Choose Cash on Delivery.");
        }

        // 2) Reserve stock with atomic conditional updates (two buyers can never oversell the last item)
        List<Reservation> reserved = new ArrayList<>();
        boolean couponTaken = false;

        try {
            for (Cart cart : cartItems) {
                Product product = products.get(cart.getProductId());

                if (product.getStock() == null) {
                    continue; // stock is not tracked for this product
                }

                if (!reserveStock(product.getId(), cart.getQuantity())) {
                    throw ApiException.conflict(product.getName() + " just went out of stock. Please review your cart.");
                }

                reserved.add(new Reservation(product.getId(), cart.getQuantity()));
            }

            if (quote.couponCode() != null) {
                if (!couponService.reserve(quote.couponCode())) {
                    throw ApiException.badRequest("This coupon has just been fully used");
                }
                couponTaken = true;
            }
        } catch (RuntimeException e) {
            restoreStock(reserved);
            throw e;
        }

        // 3) Save the order and its items; undo the reservations if anything fails
        Order savedOrder = null;
        List<OrderItem> items = new ArrayList<>();

        try {
            Instant now = Instant.now();
            String firstStatus = online ? Order.PENDING_PAYMENT : Order.PLACED;

            Order order = new Order();
            order.setUserId(userId);
            order.setCustomerName(user.getName());
            order.setEmail(user.getEmail());
            order.setPhone(phone);
            order.setAddress(addressText);
            order.setShippingAddress(shipping);
            order.setSubtotal(quote.subtotal());
            order.setDiscountAmount(quote.discount());
            order.setShippingAmount(quote.shipping());
            order.setCouponCode(quote.couponCode());
            order.setTotalAmount(quote.total());
            order.setPaymentMethod(online ? Order.ONLINE : Order.COD);
            order.setPaymentStatus(online ? Order.PAY_PENDING : Order.PAY_COD);
            order.setStatus(firstStatus);
            order.setCreatedAt(now);
            order.getHistory().add(new OrderStatusEvent(firstStatus, now));

            savedOrder = orderRepository.save(order);

            for (Cart cart : cartItems) {
                Product product = products.get(cart.getProductId());

                OrderItem item = new OrderItem();
                item.setOrderId(savedOrder.getId());
                item.setProductId(product.getId());
                item.setQuantity(cart.getQuantity());
                item.setPrice(product.getPrice());
                item.setProductName(product.getName());
                item.setImage(product.getImage());
                items.add(item);
            }

            orderItemRepository.saveAll(items);
        } catch (RuntimeException e) {
            restoreStock(reserved);
            if (couponTaken) {
                couponService.release(quote.couponCode());
            }

            if (savedOrder != null) {
                orderItemRepository.deleteAll(orderItemRepository.findByOrderId(savedOrder.getId()));
                orderRepository.deleteById(savedOrder.getId());
            }

            throw e;
        }

        cartRepository.deleteAll(cartItems);

        if (!online) {
            notifications.orderPlaced(savedOrder, items);
        }

        return toResponses(List.of(savedOrder)).get(0);
    }

    /** Decides where the order is delivered and validates it on the server. Null means "old style" phone + text. */
    private ShippingAddress resolveAddress(String userId, User user, OrderRequest request) {
        if (request.addressId() != null && !request.addressId().isBlank()) {
            Address saved = addressService.get(userId, request.addressId());
            return AddressService.toSnapshot(saved);
        }

        if (request.shippingAddress() != null) {
            AddressService.validate(request.shippingAddress());
            ShippingAddress snapshot = AddressService.toSnapshot(request.shippingAddress());

            if (Boolean.TRUE.equals(request.saveAddress())) {
                addressService.create(userId, request.shippingAddress());
            }
            return snapshot;
        }

        if (request.phone() == null || request.phone().isBlank()) {
            throw ApiException.badRequest("Phone number is required");
        }
        if (request.address() == null || request.address().trim().length() < 8) {
            throw ApiException.badRequest("Delivery address is required (at least 8 characters)");
        }
        return null;
    }

    // Get Orders By User (newest first)
    public List<OrderResponse> getOrders(String userId) {
        return toResponses(orderRepository.findByUserId(userId));
    }

    // One order - only for its owner or an admin
    public OrderResponse getOrder(String orderId, String userId, boolean admin) {
        Order order = findAccessible(orderId, userId, admin);
        return toResponses(List.of(order)).get(0);
    }

    // Cancel Order - owner (or admin), only while it is still PLACED
    public Order cancelOrder(String orderId, String userId, boolean admin) {
        Order order = findAccessible(orderId, userId, admin);

        if (!Order.PLACED.equals(order.getStatus()) && !Order.PENDING_PAYMENT.equals(order.getStatus())) {
            throw ApiException.conflict("Only orders that have not shipped yet can be cancelled");
        }

        return changeStatus(order, Order.CANCELLED);
    }

    // Update Status - admin only (enforced in the controller), must follow the allowed flow
    public Order updateStatus(String orderId, String status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> ApiException.notFound("Order not found"));

        String target = status == null ? "" : status.trim().toUpperCase();

        if (!FLOW.containsKey(target)) {
            throw ApiException.badRequest("Unknown status: " + status);
        }

        Set<String> allowed = FLOW.getOrDefault(order.getStatus(), Set.of());

        if (!allowed.contains(target)) {
            throw ApiException.conflict("An order that is " + order.getStatus() + " cannot be changed to " + target);
        }

        return changeStatus(order, target);
    }

    // Delete Order - only cancelled orders can be deleted
    public void deleteOrder(String orderId, String userId, boolean admin) {
        Order order = findAccessible(orderId, userId, admin);

        if (!Order.CANCELLED.equals(order.getStatus())) {
            throw ApiException.conflict("Only cancelled orders can be deleted");
        }

        orderItemRepository.deleteAll(orderItemRepository.findByOrderId(orderId));
        orderRepository.deleteById(orderId);
    }

    // Get All Orders (admin), newest first
    public List<Order> getAllOrders() {
        return orderRepository.findAll().stream()
                .sorted(NEWEST_FIRST)
                .toList();
    }

    // ------------------------------------------------------------------ helpers

    private static final Comparator<Order> NEWEST_FIRST = Comparator
            .comparing(Order::getCreatedAt, Comparator.nullsFirst(Comparator.<Instant>naturalOrder()))
            .thenComparing(Order::getId, Comparator.nullsFirst(Comparator.<String>naturalOrder()))
            .reversed();

    private Order findAccessible(String orderId, String userId, boolean admin) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> ApiException.notFound("Order not found"));

        if (!admin && !userId.equals(order.getUserId())) {
            throw ApiException.notFound("Order not found");
        }

        return order;
    }

    private Order changeStatus(Order order, String newStatus) {
        order.setStatus(newStatus);

        if (order.getHistory() == null) {
            order.setHistory(new ArrayList<>());
        }
        order.getHistory().add(new OrderStatusEvent(newStatus, Instant.now()));

        if (Order.CANCELLED.equals(newStatus)) {
            List<Reservation> toRestore = orderItemRepository.findByOrderId(order.getId()).stream()
                    .map(item -> new Reservation(item.getProductId(), item.getQuantity()))
                    .toList();
            restoreStock(toRestore);
            couponService.release(order.getCouponCode());
        }

        if (Order.DELIVERED.equals(newStatus) && Order.COD.equals(order.getPaymentMethod())) {
            order.setPaymentStatus(Order.PAY_PAID); // the cash was collected at the door
        }

        Order saved = orderRepository.save(order);

        if (Order.CANCELLED.equals(newStatus)) {
            // Online payments that were already collected are refunded in full.
            saved = paymentService.refundOrder(saved, saved.getTotalAmount() == null ? 0 : saved.getTotalAmount(), "Order cancelled");
        }

        notifications.orderStatusChanged(saved);
        return saved;
    }

    /** Cancels online orders whose payment never arrived, and gives their stock and coupon back. */
    public int expireUnpaidOrders() {
        Instant cutoff = Instant.now().minus(Duration.ofMinutes(unpaidOrderMinutes));
        int expired = 0;

        for (Order order : orderRepository.findByStatusAndCreatedAtBefore(Order.PENDING_PAYMENT, cutoff)) {
            Instant now = Instant.now();

            // Atomic: if a payment is being confirmed right now, the order is no longer PENDING_PAYMENT and is skipped.
            long modified = mongoTemplate.updateFirst(
                    new Query(Criteria.where("id").is(order.getId()).and("status").is(Order.PENDING_PAYMENT).and("paymentStatus").is(Order.PAY_PENDING)),
                    new Update().set("status", Order.CANCELLED).push("history", new OrderStatusEvent(Order.CANCELLED, now)),
                    Order.class).getModifiedCount();

            if (modified == 1) {
                List<Reservation> toRestore = orderItemRepository.findByOrderId(order.getId()).stream()
                        .map(item -> new Reservation(item.getProductId(), item.getQuantity()))
                        .toList();
                restoreStock(toRestore);
                couponService.release(order.getCouponCode());
                notifications.notifyUser(order.getUserId(), "ORDER", "Order expired",
                        "Order #" + order.getId() + " was cancelled because the payment was not completed.", "/orders/" + order.getId());
                expired++;
            }
        }

        return expired;
    }

    private boolean reserveStock(String productId, int quantity) {
        Query query = new Query(Criteria.where("id").is(productId).and("stock").gte(quantity));

        Product updated = mongoTemplate.findAndModify(
                query,
                new Update().inc("stock", -quantity),
                FindAndModifyOptions.options().returnNew(true),
                Product.class);

        return updated != null;
    }

    private void restoreStock(List<Reservation> reservations) {
        for (Reservation reservation : reservations) {
            // "stock != null" so products that do not track stock are left alone
            Query query = new Query(Criteria.where("id").is(reservation.productId()).and("stock").ne(null));
            mongoTemplate.updateFirst(query, new Update().inc("stock", reservation.quantity()), Product.class);
        }
    }

    private List<OrderResponse> toResponses(List<Order> orders) {
        if (orders.isEmpty()) {
            return List.of();
        }

        List<Order> sorted = orders.stream().sorted(NEWEST_FIRST).toList();

        Map<String, List<OrderItem>> itemsByOrder = orderItemRepository
                .findByOrderIdIn(sorted.stream().map(Order::getId).toList())
                .stream()
                .collect(Collectors.groupingBy(OrderItem::getOrderId));

        // Older order items have no name/image snapshot - fill those from the product if it still exists
        List<String> missing = itemsByOrder.values().stream()
                .flatMap(List::stream)
                .filter(item -> item.getProductName() == null)
                .map(OrderItem::getProductId)
                .distinct()
                .toList();

        Map<String, Product> fallback = new HashMap<>();
        if (!missing.isEmpty()) {
            productRepository.findAllById(missing).forEach(product -> fallback.put(product.getId(), product));
        }

        List<OrderResponse> responses = new ArrayList<>();

        for (Order order : sorted) {
            List<OrderItemResponse> items = itemsByOrder.getOrDefault(order.getId(), List.of()).stream()
                    .map(item -> {
                        Product product = fallback.get(item.getProductId());
                        String name = item.getProductName() != null
                                ? item.getProductName()
                                : (product != null ? product.getName() : "Product no longer available");
                        String image = item.getImage() != null
                                ? item.getImage()
                                : (product != null ? product.getImage() : null);
                        return new OrderItemResponse(item.getProductId(), name, image, item.getPrice(), item.getQuantity());
                    })
                    .toList();

            responses.add(new OrderResponse(
                    order.getId(),
                    order.getTotalAmount(),
                    order.getStatus(),
                    items,
                    order.getCreatedAt() == null ? null : order.getCreatedAt().toString(),
                    order.getCustomerName(),
                    order.getPhone(),
                    order.getAddress(),
                    order.getHistory() == null ? List.of() : order.getHistory(),
                    order.getSubtotal(),
                    order.getDiscountAmount(),
                    order.getShippingAmount(),
                    order.getCouponCode(),
                    order.getPaymentMethod() == null ? Order.COD : order.getPaymentMethod(),
                    order.getPaymentStatus(),
                    order.getRefundStatus(),
                    order.getRefundAmount(),
                    order.getShippingAddress(),
                    returnEligibleUntil(order)
            ));
        }

        return responses;
    }

    /** Last moment a delivered order can still be returned (null if the order is not delivered). */
    private String returnEligibleUntil(Order order) {
        if (!Order.DELIVERED.equals(order.getStatus()) || order.getHistory() == null) {
            return null;
        }
        for (OrderStatusEvent event : order.getHistory()) {
            if (Order.DELIVERED.equals(event.status()) && event.at() != null) {
                return event.at().plus(Duration.ofDays(returnWindowDays)).toString();
            }
        }
        return null;
    }
}
