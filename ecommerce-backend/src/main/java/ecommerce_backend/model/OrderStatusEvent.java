package ecommerce_backend.model;

import java.time.Instant;

/** One entry of an order's tracking timeline (stored inside the order document). */
public record OrderStatusEvent(String status, Instant at) {
}
