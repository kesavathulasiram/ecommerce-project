package ecommerce_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** An image the admin uploaded through the backend, sent back when the product is saved. */
public record UploadedImageRequest(
        @NotBlank @Size(max = 2000) @Pattern(regexp = "^https://\\S+$", message = "Uploaded image URL must be https") String url,
        @NotBlank @Size(max = 300) String publicId
) {
}
