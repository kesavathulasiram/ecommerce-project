package ecommerce_backend.dto;

public record ReviewResponse(
        String id,
        String productId,
        String userName,
        int rating,
        String comment,
        String createdAt,
        boolean mine
) {
}
