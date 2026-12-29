package ecommerce_backend.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ProductRequest(
        @NotBlank(message = "Product name is required")
        @Size(max = 150, message = "Name must be at most 150 characters")
        String name,

        @NotNull(message = "Price is required")
        @DecimalMin(value = "0.01", message = "Price must be greater than 0")
        @DecimalMax(value = "100000000", message = "Price is too large")
        Double price,

        @Size(max = 2000, message = "Image URL is too long")
        @Pattern(regexp = "^$|^https?://\\S+$", message = "Image must be an http(s) URL")
        String image,

        @Size(max = 8, message = "A product can have at most 8 images")
        java.util.List<@Size(max = 2000, message = "Image URL is too long") @Pattern(regexp = "^https?://\\S+$", message = "Every image must be an http(s) URL") String> images,

        @Size(max = 8, message = "A product can have at most 8 images")
        java.util.List<@jakarta.validation.Valid UploadedImageRequest> uploadedImages,

        @NotBlank(message = "Category is required")
        @Size(max = 50, message = "Category must be at most 50 characters")
        String category,

        @Size(max = 3000, message = "Description must be at most 3000 characters")
        String description,

        @NotNull(message = "Stock is required")
        @Min(value = 0, message = "Stock cannot be negative")
        Integer stock
) {
}
