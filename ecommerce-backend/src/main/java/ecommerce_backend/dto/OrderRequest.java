package ecommerce_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Only delivery details are accepted from the client. The user, the items and the
 * total amount are always computed on the server.
 */
public record OrderRequest(
        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = "^[0-9]{10}$", message = "Enter a valid 10 digit phone number")
        String phone,

        @NotBlank(message = "Delivery address is required")
        @Size(min = 8, max = 500, message = "Address must be 8 to 500 characters")
        String address
) {
}
