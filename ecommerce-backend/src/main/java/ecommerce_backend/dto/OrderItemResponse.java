package ecommerce_backend.dto;

public record OrderItemResponse(
        String productId,
        String productName,
        String image,
        Double price,
        int quantity
) {
}
