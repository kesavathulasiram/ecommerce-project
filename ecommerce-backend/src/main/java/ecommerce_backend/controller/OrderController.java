package ecommerce_backend.controller;

import ecommerce_backend.dto.OrderRequest;
import ecommerce_backend.dto.OrderResponse;
import ecommerce_backend.dto.PriceQuote;
import ecommerce_backend.dto.QuoteRequest;
import ecommerce_backend.model.Order;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    // Create Order from my cart (amount, items and user are computed on the server)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse createOrder(@Valid @RequestBody OrderRequest request) {
        rejectAdmin();
        return orderService.createOrder(SecurityUtils.currentUserId(), request);
    }

    // Server-side price (with optional coupon) for the checkout page
    @PostMapping("/quote")
    public PriceQuote quote(@Valid @RequestBody QuoteRequest request) {
        rejectAdmin();
        return orderService.quote(SecurityUtils.currentUserId(), request.couponCode());
    }

    // My orders
    @GetMapping("/my")
    public List<OrderResponse> getMyOrders() {
        return orderService.getOrders(SecurityUtils.currentUserId());
    }

    // Legacy path: still works, but only for your own id
    @GetMapping("/{userId}")
    public List<OrderResponse> getOrders(@PathVariable String userId) {
        SecurityUtils.requireSelf(userId);
        return orderService.getOrders(userId);
    }

    // One order with full tracking details (owner or admin)
    @GetMapping("/detail/{orderId}")
    public OrderResponse getOrder(@PathVariable String orderId) {
        return orderService.getOrder(orderId, SecurityUtils.currentUserId(), SecurityUtils.isAdmin());
    }

    // Cancel Order (owner or admin, only while PLACED)
    @PutMapping("/cancel/{orderId}")
    public Order cancelOrder(@PathVariable String orderId) {
        return orderService.cancelOrder(orderId, SecurityUtils.currentUserId(), SecurityUtils.isAdmin());
    }

    // Delete Order (owner or admin, only when CANCELLED)
    @DeleteMapping("/{orderId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteOrder(@PathVariable String orderId) {
        orderService.deleteOrder(orderId, SecurityUtils.currentUserId(), SecurityUtils.isAdmin());
    }

    // Update Order Status (admin)
    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public Order updateStatus(@PathVariable String id, @RequestParam String status) {
        return orderService.updateStatus(id, status);
    }

    // Get All Orders (admin)
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<Order> getAllOrders() {
        return orderService.getAllOrders();
    }

    private static void rejectAdmin() {
        if (SecurityUtils.isAdmin()) {
            throw ecommerce_backend.exception.ApiException.adminCannotOrder();
        }
    }
}
