package ecommerce_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Google ID token used to link a Google account to the signed-in account. */
public record GoogleLinkRequest(
        @NotBlank(message = "Google sign-in token is missing")
        @Size(max = 4000)
        String credential
) {
}
