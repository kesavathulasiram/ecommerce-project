package ecommerce_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Sign-in with a mobile number and a one-time code. */
public record PhoneOtpLoginRequest(
        @NotBlank(message = "Mobile number is required")
        @Size(max = 20)
        String phone,
        @NotBlank(message = "Verify the OTP first")
        @Size(max = 4000)
        String otpToken
) {
}
