package ecommerce_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Registration with a mobile number verified by OTP. The password and email are optional. */
public record MobileRegisterRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 80, message = "Name must be at most 80 characters")
        String name,
        @NotBlank(message = "Mobile number is required")
        @Size(max = 20)
        String phone,
        @NotBlank(message = "Verify your mobile number with the OTP first")
        @Size(max = 4000)
        String otpToken,
        @Size(max = 72)
        String password,
        @Size(max = 120)
        String email
) {
}
