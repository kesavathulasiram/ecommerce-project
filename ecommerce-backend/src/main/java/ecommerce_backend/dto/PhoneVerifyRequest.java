package ecommerce_backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PhoneVerifyRequest(
        @NotBlank(message = "Mobile number is required")
        @Size(max = 20, message = "Enter a valid mobile number")
        String phone,

        @NotBlank(message = "Verification token is required")
        @Size(max = 4000, message = "Invalid verification token")
        String otpToken) {
}
