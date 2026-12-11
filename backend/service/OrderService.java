package ecommerce_backend.service;

import ecommerce_backend.dto.OrderItemResponse;
import ecommerce_backend.dto.OrderResponse;
import ecommerce_backend.model.Cart;
import ecommerce_backend.model.Order;
import ecommerce_backend.model.OrderItem;
import ecommerce_backend.model.Product;
import ecommerce_backend.repository.CartRepository;
import ecommerce_backend.repository.OrderItemRepository;
import ecommerce_backend.repository.OrderRepository;
import ecommerce_backend.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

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

        order.setStatus("PLACED");

        Order savedOrder = orderRepository.save(order);

        List<Cart> cartItems = cartRepository.findByUserId(order.getUserId());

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

        cartRepository.deleteAll(cartItems);

        return savedOrder;
    }

    // Get Orders By User
    public List<OrderResponse> getOrders(String userId) {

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

    // Cancel Order
    public Order cancelOrder(String orderId) {

        Order order = orderRepository.findById(orderId)
                .orElse(null);

        if (order != null) {

            order.setStatus("CANCELLED");

            return orderRepository.save(order);
        }

        return null;
    }

    // Update Status
    public Order updateStatus(String orderId, String status) {

        Order order = orderRepository.findById(orderId)
                .orElse(null);

        if (order != null) {

            order.setStatus(status);

            return orderRepository.save(order);
        }

        return null;
    }

    // Delete Order
    public void deleteOrder(String orderId) {

        List<OrderItem> items =
                orderItemRepository.findByOrderId(orderId);

        orderItemRepository.deleteAll(items);

        orderRepository.deleteById(orderId);
    }

    // Get All Orders
    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }
}