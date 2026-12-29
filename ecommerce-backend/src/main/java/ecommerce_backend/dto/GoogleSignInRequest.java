package ecommerce_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Google ID token from Google Sign-In. The optional phone and OTP token verify a mobile number as well. */
public record GoogleSignInRequest(
        @NotBlank(message = "Google sign-in token is missing")
        @Size(max = 4000)
        String credential,
        @Size(max = 20)
        String phone,
        @Size(max = 4000)
        String otpToken
) {
}
