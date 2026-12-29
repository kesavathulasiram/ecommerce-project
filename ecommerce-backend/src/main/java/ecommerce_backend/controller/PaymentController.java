package ecommerce_backend.controller;

import ecommerce_backend.model.Order;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.PaymentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    public record CreateRequest(@NotBlank(message = "Order id is required") String orderId) {
    }

    public record VerifyRequest(
            @NotBlank(message = "Order id is required") String orderId,
            @NotBlank(message = "Razorpay order id is required") String razorpayOrderId,
            @NotBlank(message = "Razorpay payment id is required") String razorpayPaymentId,
            @NotBlank(message = "Razorpay signature is required") String razorpaySignature) {
    }

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    /** Public: lets the website know whether online payment is available (only the public Key ID is returned). */
    @GetMapping("/config")
    public Map<String, Object> config() {
        return paymentService.publicConfig();
    }

    @PostMapping("/razorpay/order")
    public Map<String, Object> createOrder(@Valid @RequestBody CreateRequest request) {
        return paymentService.createRazorpayOrder(SecurityUtils.currentUserId(), request.orderId());
    }

    @PostMapping("/razorpay/verify")
    public Map<String, Object> verify(@Valid @RequestBody VerifyRequest request) {
        Order order = paymentService.verifyCheckout(SecurityUtils.currentUserId(), request.orderId(),
                request.razorpayOrderId(), request.razorpayPaymentId(), request.razorpaySignature());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("orderId", order.getId());
        result.put("paymentStatus", order.getPaymentStatus());
        result.put("status", order.getStatus());
        return result;
    }

    /**
     * Razorpay calls this URL. It must be reachable without login, so the X-Razorpay-Signature header
     * (HMAC of the raw body with the webhook secret) is the only thing that authorises a request.
     */
    @PostMapping("/razorpay/webhook")
    public ResponseEntity<Map<String, String>> webhook(
            @RequestBody String rawBody,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature,
            @RequestHeader(value = "X-Razorpay-Event-Id", required = false) String eventId) {

        PaymentService.WebhookResult result = paymentService.handleWebhook(rawBody, signature, eventId);

        return switch (result) {
            case BAD_SIGNATURE -> ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", "Invalid signature"));
            case NOT_CONFIGURED -> ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("message", "Webhook is not configured"));
            default -> ResponseEntity.ok(Map.of("status", result.name()));
        };
    }
}
