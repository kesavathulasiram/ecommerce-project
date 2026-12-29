package ecommerce_backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record CouponRequest(
        @NotBlank(message = "Coupon code is required")
        @Pattern(regexp = "^[A-Za-z0-9_-]{3,20}$", message = "Code must be 3-20 letters, numbers, - or _")
        String code,

        @Size(max = 200, message = "Description is too long")
        String description,

        @NotBlank(message = "Type is required")
        @Pattern(regexp = "^(PERCENT|FLAT)$", message = "Type must be PERCENT or FLAT")
        String type,

        @NotNull(message = "Value is required")
        @DecimalMin(value = "0.01", message = "Value must be greater than 0")
        Double value,

        @DecimalMin(value = "0", message = "Minimum order cannot be negative")
        Double minOrderAmount,

        @DecimalMin(value = "0", message = "Maximum discount cannot be negative")
        Double maxDiscount,

        Instant expiresAt,

        Integer usageLimit,

        Integer perUserLimit,

        Boolean active,

        Boolean publicOffer
) {
}
