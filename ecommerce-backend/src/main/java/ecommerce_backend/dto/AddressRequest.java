package ecommerce_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** One delivery address as typed (or auto-filled and then confirmed) by the customer. */
public record AddressRequest(
        @Size(max = 30, message = "Label is too long")
        String label,

        @NotBlank(message = "Full name is required")
        @Size(max = 80, message = "Name is too long")
        String fullName,

        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = "^[6-9][0-9]{9}$", message = "Enter a valid 10 digit Indian mobile number")
        String phone,

        @NotBlank(message = "House / door number is required")
        @Size(max = 60, message = "House number is too long")
        String house,

        @Size(max = 100, message = "Building name is too long")
        String building,

        @NotBlank(message = "Street is required")
        @Size(max = 120, message = "Street is too long")
        String street,

        @NotBlank(message = "Area / locality is required")
        @Size(max = 100, message = "Area is too long")
        String area,

        @NotBlank(message = "City is required")
        @Size(max = 80, message = "City is too long")
        String city,

        @NotBlank(message = "District is required")
        @Size(max = 80, message = "District is too long")
        String district,

        @NotBlank(message = "State is required")
        @Size(max = 60, message = "State is too long")
        String state,

        @NotBlank(message = "Pincode is required")
        @Pattern(regexp = "^[1-9][0-9]{5}$", message = "Enter a valid 6 digit pincode")
        String pincode,

        @Size(max = 40, message = "Country is too long")
        String country,

        Boolean makeDefault
) {
}
