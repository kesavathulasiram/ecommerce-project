package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Talks to the Razorpay REST API (Basic auth with Key ID + Key Secret) and verifies signatures.
 * Documented flow: server creates the order -> browser Checkout pays -> server verifies HMAC-SHA256 signature.
 * The Key Secret and Webhook Secret never leave the server.
 */
@Service
public class RazorpayService {

    private static final Logger log = LoggerFactory.getLogger(RazorpayService.class);
    private static final ParameterizedTypeReference<Map<String, Object>> MAP = new ParameterizedTypeReference<>() {
    };

    private final String keyId;
    private final String keySecret;
    private final String webhookSecret;
    private final String apiBase;
    private final RestClient client;

    public RazorpayService(@Value("${app.razorpay.key-id:}") String keyId,
                           @Value("${app.razorpay.key-secret:}") String keySecret,
                           @Value("${app.razorpay.webhook-secret:}") String webhookSecret,
                           @Value("${app.razorpay.api-base}") String apiBase) {
        this.keyId = keyId == null ? "" : keyId.trim();
        this.keySecret = keySecret == null ? "" : keySecret.trim();
        this.webhookSecret = webhookSecret == null ? "" : webhookSecret.trim();
        this.apiBase = apiBase.endsWith("/") ? apiBase.substring(0, apiBase.length() - 1) : apiBase;

        HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(20));
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    public boolean isConfigured() {
        return !keyId.isEmpty() && !keySecret.isEmpty();
    }

    public boolean isWebhookConfigured() {
        return !webhookSecret.isEmpty();
    }

    public String getKeyId() {
        return keyId;
    }

    /** "test" for rzp_test_ keys, "live" for rzp_live_ keys. */
    public String mode() {
        return keyId.startsWith("rzp_live_") ? "live" : "test";
    }

    /** amount in paise. Returns Razorpay's order object (id, amount, currency, status ...). */
    public Map<String, Object> createOrder(long amountPaise, String receipt, Map<String, String> notes) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("amount", amountPaise);
        body.put("currency", "INR");
        body.put("receipt", receipt);
        body.put("notes", notes);
        return post("/orders", body);
    }

    public Map<String, Object> fetchPayment(String paymentId) {
        requireConfigured();
        try {
            return client.get().uri(apiBase + "/payments/" + paymentId)
                    .header(HttpHeaders.AUTHORIZATION, basicAuth()).retrieve().body(MAP);
        } catch (RestClientResponseException e) {
            throw gatewayError("fetch payment", e);
        } catch (Exception e) {
            throw ApiException.unavailable("The payment gateway is not reachable right now. Please try again.");
        }
    }

    public Map<String, Object> refund(String paymentId, long amountPaise, String orderId) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("amount", amountPaise);
        body.put("speed", "normal");
        body.put("receipt", "refund_" + orderId);
        body.put("notes", Map.of("orderId", orderId));
        return post("/payments/" + paymentId + "/refund", body);
    }

    private Map<String, Object> post(String path, Map<String, Object> body) {
        requireConfigured();
        try {
            return client.post().uri(apiBase + path)
                    .header(HttpHeaders.AUTHORIZATION, basicAuth())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(MAP);
        } catch (RestClientResponseException e) {
            throw gatewayError(path, e);
        } catch (Exception e) {
            throw ApiException.unavailable("The payment gateway is not reachable right now. Please try again.");
        }
    }

    private ApiException gatewayError(String what, RestClientResponseException e) {
        // The Razorpay error body contains a description but never our secrets.
        log.warn("Razorpay call '{}' failed with HTTP {}: {}", what, e.getStatusCode().value(), truncate(e.getResponseBodyAsString()));
        return new ApiException(HttpStatus.BAD_GATEWAY, "The payment gateway rejected the request. Please try again or contact support.");
    }

    private static String truncate(String text) {
        return text == null ? "" : (text.length() > 300 ? text.substring(0, 300) : text);
    }

    private void requireConfigured() {
        if (!isConfigured()) {
            throw ApiException.unavailable("Online payment is not configured on the server");
        }
    }

    private String basicAuth() {
        String raw = keyId + ":" + keySecret;
        return "Basic " + java.util.Base64.getEncoder().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }

    // ------------------------------------------------------------------ signatures

    /** Razorpay Checkout signature: HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, key_secret). */
    public boolean verifyPaymentSignature(String razorpayOrderId, String razorpayPaymentId, String signature) {
        if (keySecret.isEmpty() || razorpayOrderId == null || razorpayPaymentId == null || signature == null) {
            return false;
        }
        return constantTimeEquals(hmacHex(keySecret, razorpayOrderId + "|" + razorpayPaymentId), signature.trim());
    }

    /** Webhook signature: HMAC_SHA256(raw request body, webhook_secret) compared with X-Razorpay-Signature. */
    public boolean verifyWebhookSignature(String rawBody, String signature) {
        if (webhookSecret.isEmpty() || rawBody == null || signature == null) {
            return false;
        }
        return constantTimeEquals(hmacHex(webhookSecret, rawBody), signature.trim());
    }

    static String hmacHex(String secret, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("HMAC failed", e);
        }
    }

    static boolean constantTimeEquals(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
