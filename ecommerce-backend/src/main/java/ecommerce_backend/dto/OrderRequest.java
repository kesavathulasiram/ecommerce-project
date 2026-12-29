package ecommerce_backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Only delivery details, an optional coupon and the payment method come from the client.
 * The user, the items and every amount are always computed on the server.
 * Delivery details can be: a saved addressId, a full shippingAddress, or (old clients) phone + address text.
 */
public record OrderRequest(
        @Pattern(regexp = "^([0-9]{10})?$", message = "Enter a valid 10 digit phone number")
        String phone,

        @Size(max = 500, message = "Address must be at most 500 characters")
        String address,

        String addressId,

        @Valid
        AddressRequest shippingAddress,

        Boolean saveAddress,

        @Size(max = 20, message = "Invalid coupon code")
        String couponCode,

        @Pattern(regexp = "^(COD|ONLINE)?$", message = "Payment method must be COD or ONLINE")
        String paymentMethod
) {
}
