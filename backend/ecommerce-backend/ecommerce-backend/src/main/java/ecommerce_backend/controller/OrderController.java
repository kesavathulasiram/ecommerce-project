package ecommerce_backend.controller;

import ecommerce_backend.model.Order;
import ecommerce_backend.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import ecommerce_backend.dto.OrderResponse;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "http://localhost:5173")
public class OrderController {


    @Autowired
    private OrderService orderService;



    // Create Order (Checkout)
    @PostMapping
    public Order createOrder(@RequestBody Order order) {

        return orderService.createOrder(order);

    }

    @GetMapping("/{userId}")
    public List<OrderResponse> getOrders(@PathVariable Long userId) {
        return orderService.getOrders(userId);
    }

    @PutMapping("/cancel/{orderId}")
    public Order cancelOrder(@PathVariable Long orderId) {

        return orderService.cancelOrder(orderId);

    }
    @DeleteMapping("/{orderId}")
    public void deleteOrder(@PathVariable Long orderId) {

        orderService.deleteOrder(orderId);

    }
    @PutMapping("/{id}/status")
    public Order updateStatus(
            @PathVariable Long id,
            @RequestParam String status
    ) {

        return orderService.updateStatus(id, status);

    }
    @GetMapping
    public List<Order> getAllOrders() {
        return orderService.getAllOrders();
    }
}