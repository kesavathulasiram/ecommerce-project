package ecommerce_backend.dto;

public record CartResponse(
        String cartId,
        String productId,
        String productName,
        Double price,
        String image,
        int quantity,
        Integer stock
) {
}
