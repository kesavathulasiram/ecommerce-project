package ecommerce_backend.dto;

import ecommerce_backend.model.OrderStatusEvent;

import java.util.List;

public record OrderResponse(
        String orderId,
        Double totalAmount,
        String status,
        List<OrderItemResponse> items,
        String createdAt,
        String customerName,
        String phone,
        String address,
        List<OrderStatusEvent> history
) {
}
