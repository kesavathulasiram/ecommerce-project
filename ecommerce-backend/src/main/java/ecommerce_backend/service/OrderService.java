package ecommerce_backend.service;

import ecommerce_backend.dto.OrderItemResponse;
import ecommerce_backend.dto.OrderRequest;
import ecommerce_backend.dto.OrderResponse;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.Cart;
import ecommerce_backend.model.Order;
import ecommerce_backend.model.OrderItem;
import ecommerce_backend.model.OrderStatusEvent;
import ecommerce_backend.model.Product;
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
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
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

    public OrderService(OrderRepository orderRepository,
                        CartRepository cartRepository,
                        ProductRepository productRepository,
                        OrderItemRepository orderItemRepository,
                        UserRepository userRepository,
                        MongoTemplate mongoTemplate) {
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
        this.orderItemRepository = orderItemRepository;
        this.userRepository = userRepository;
        this.mongoTemplate = mongoTemplate;
    }

    /**
     * Creates an order from the logged-in user's CART. Prices, quantities and the total are all taken
     * from the database - the client only supplies the phone number and address.
     */
    public OrderResponse createOrder(String userId, OrderRequest request) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));

        List<Cart> cartItems = cartRepository.findByUserId(userId);

        if (cartItems.isEmpty()) {
            throw ApiException.badRequest("Your cart is empty");
        }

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

        // 2) Reserve stock with atomic conditional updates (two buyers can never oversell the last item)
        List<Reservation> reserved = new ArrayList<>();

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
        } catch (RuntimeException e) {
            restoreStock(reserved);
            throw e;
        }

        // 3) Save the order and its items; undo the stock reservation if anything fails
        Order savedOrder = null;

        try {
            BigDecimal total = BigDecimal.ZERO;
            for (Cart cart : cartItems) {
                Product product = products.get(cart.getProductId());
                total = total.add(BigDecimal.valueOf(product.getPrice()).multiply(BigDecimal.valueOf(cart.getQuantity())));
            }

            Instant now = Instant.now();

            Order order = new Order();
            order.setUserId(userId);
            order.setCustomerName(user.getName());
            order.setEmail(user.getEmail());
            order.setPhone(request.phone());
            order.setAddress(request.address().trim());
            order.setTotalAmount(total.setScale(2, RoundingMode.HALF_UP).doubleValue());
            order.setStatus(Order.PLACED);
            order.setCreatedAt(now);
            order.getHistory().add(new OrderStatusEvent(Order.PLACED, now));

            savedOrder = orderRepository.save(order);

            List<OrderItem> items = new ArrayList<>();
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

            if (savedOrder != null) {
                orderItemRepository.deleteAll(orderItemRepository.findByOrderId(savedOrder.getId()));
                orderRepository.deleteById(savedOrder.getId());
            }

            throw e;
        }

        cartRepository.deleteAll(cartItems);

        return toResponses(List.of(savedOrder)).get(0);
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

        if (!Order.PLACED.equals(order.getStatus())) {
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
        }

        return orderRepository.save(order);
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
                    order.getHistory() == null ? List.of() : order.getHistory()
            ));
        }

        return responses;
    }
}
