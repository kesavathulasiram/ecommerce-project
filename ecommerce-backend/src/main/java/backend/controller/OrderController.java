package ecommerce_backend.controller;

import ecommerce_backend.dto.OrderResponse;
import ecommerce_backend.model.Order;
import ecommerce_backend.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins ={ "http://localhost:5173",
        "https://ecommerce-frontend-mmki.onrender.com" })
public class OrderController {

    @Autowired
    private OrderService orderService;

    // Create Order
    @PostMapping
    public Order createOrder(@RequestBody Order order) {
        return orderService.createOrder(order);
    }

    // Get User Orders
    @GetMapping("/{userId}")
    public List<OrderResponse> getOrders(@PathVariable String userId) {
        return orderService.getOrders(userId);
    }

    // Cancel Order
    @PutMapping("/cancel/{orderId}")
    public Order cancelOrder(@PathVariable String orderId) {
        return orderService.cancelOrder(orderId);
    }

    // Delete Order
    @DeleteMapping("/{orderId}")
    public void deleteOrder(@PathVariable String orderId) {
        orderService.deleteOrder(orderId);
    }

    // Update Order Status
    @PutMapping("/{id}/status")
    public Order updateStatus(
            @PathVariable String id,
            @RequestParam String status
    ) {
        return orderService.updateStatus(id, status);
    }

    // Get All Orders
    @GetMapping
    public List<Order> getAllOrders() {
        return orderService.getAllOrders();
    }
}