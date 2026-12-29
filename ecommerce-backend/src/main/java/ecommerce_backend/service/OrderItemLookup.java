package ecommerce_backend.service;

import ecommerce_backend.model.OrderItem;
import ecommerce_backend.repository.OrderItemRepository;
import org.springframework.stereotype.Component;

import java.util.List;

/** Tiny helper so PaymentService can read an order's items without depending on OrderService. */
@Component
public class OrderItemLookup {

    private final OrderItemRepository repository;

    public OrderItemLookup(OrderItemRepository repository) {
        this.repository = repository;
    }

    public List<OrderItem> forOrder(String orderId) {
        return repository.findByOrderId(orderId);
    }
}
