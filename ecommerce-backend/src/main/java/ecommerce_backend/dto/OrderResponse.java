package ecommerce_backend.dto;

import ecommerce_backend.model.OrderStatusEvent;
import ecommerce_backend.model.ShippingAddress;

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
        List<OrderStatusEvent> history,
        Double subtotal,
        Double discountAmount,
        Double shippingAmount,
        String couponCode,
        String paymentMethod,
        String paymentStatus,
        String refundStatus,
        Double refundAmount,
        ShippingAddress shippingAddress,
        String returnEligibleUntil
) {
}
