package ecommerce_backend.dto;

import jakarta.validation.constraints.Size;

public record QuoteRequest(@Size(max = 20, message = "Invalid coupon code") String couponCode) {
}
