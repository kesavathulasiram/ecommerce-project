package ecommerce_backend.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

/** userId is intentionally NOT part of this request - it always comes from the JWT. */
public record CartRequest(
        @NotBlank(message = "productId is required")
        String productId,

        @Min(value = 1, message = "Quantity must be at least 1")
        @Max(value = 99, message = "Quantity cannot exceed 99")
        Integer quantity
) {
}
