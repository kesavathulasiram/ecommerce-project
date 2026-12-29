package ecommerce_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Sign-in with a verified Indian mobile number and password. */
public record PhoneLoginRequest(
        @NotBlank(message = "Mobile number is required")
        @Size(max = 20, message = "Enter a valid mobile number")
        String phone,
        @NotBlank(message = "Password is required")
        @Size(max = 200)
        String password
) {
}
