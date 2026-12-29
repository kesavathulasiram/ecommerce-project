package ecommerce_backend.dto;

/** What the cart will cost, calculated by the server. */
public record PriceQuote(double subtotal, double discount, double shipping, double total,
                         String couponCode, String couponDescription) {
}
