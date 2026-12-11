    package ecommerce_backend.service;

    import ecommerce_backend.model.Cart;
    import ecommerce_backend.model.OrderItem;
    import ecommerce_backend.model.Product;
    import ecommerce_backend.repository.OrderRepository;
    import ecommerce_backend.model.Order;
    import ecommerce_backend.repository.CartRepository;
    import ecommerce_backend.repository.OrderItemRepository;
    import ecommerce_backend.repository.ProductRepository;
    import ecommerce_backend.dto.OrderResponse;
    import ecommerce_backend.dto.OrderItemResponse;
    import java.util.ArrayList;
    import java.util.List;
    import org.springframework.beans.factory.annotation.Autowired;
    import org.springframework.stereotype.Service;

    @Service
    public class OrderService {


        @Autowired
        private OrderRepository orderRepository;

        @Autowired
        private CartRepository cartRepository;

        @Autowired
        private ProductRepository productRepository;

        @Autowired
        private OrderItemRepository orderItemRepository;



        // Create Order

        public Order createOrder(Order order) {

            // Status set
            order.setStatus("PLACED");

            // Save Order
            Order savedOrder = orderRepository.save(order);

            // Get User Cart
            List<Cart> cartItems = cartRepository.findByUserId(order.getUserId());

            // Save Order Items
            for (Cart cart : cartItems) {

                Product product = productRepository
                        .findById(cart.getProductId())
                        .orElse(null);

                if (product != null) {

                    OrderItem item = new OrderItem();

                    item.setOrderId(savedOrder.getId());
                    item.setProductId(product.getId());
                    item.setQuantity(cart.getQuantity());
                    item.setPrice(product.getPrice());

                    orderItemRepository.save(item);
                }
            }

            // Clear Cart
            cartRepository.deleteAll(cartItems);

            return savedOrder;
        }


        public List<OrderResponse> getOrders(Long userId) {

            List<Order> orders = orderRepository.findByUserId(userId);

            List<OrderResponse> response = new ArrayList<>();

            for (Order order : orders) {

                List<OrderItem> orderItems =
                        orderItemRepository.findByOrderId(order.getId());

                List<OrderItemResponse> itemResponses = new ArrayList<>();

                for (OrderItem item : orderItems) {

                    Product product = productRepository
                            .findById(item.getProductId())
                            .orElse(null);

                    if (product != null) {

                        itemResponses.add(
                                new OrderItemResponse(
                                        product.getName(),
                                        product.getImage(),
                                        item.getPrice(),
                                        item.getQuantity()
                                )
                        );
                    }
                }

                response.add(
                        new OrderResponse(
                                order.getId(),
                                order.getTotalAmount(),
                                order.getStatus(),
                                itemResponses
                        )
                );
            }

            return response;
        }
        public Order cancelOrder(Long orderId) {

            Order order = orderRepository.findById(orderId)
                    .orElse(null);

            if (order != null) {

                order.setStatus("CANCELLED");

                return orderRepository.save(order);
            }

            return null;
        }
        public Order updateStatus(Long orderId, String status) {

            Order order = orderRepository.findById(orderId)
                    .orElse(null);

            if (order != null) {

                order.setStatus(status);

                return orderRepository.save(order);
            }

            return null;
        }
        public void deleteOrder(Long orderId) {

            // முதலில் order_items delete
            List<OrderItem> items = orderItemRepository.findByOrderId(orderId);

            orderItemRepository.deleteAll(items);

            // பிறகு order delete
            orderRepository.deleteById(orderId);
        }
        public List<Order> getAllOrders() {
            return orderRepository.findAll();
        }
    }