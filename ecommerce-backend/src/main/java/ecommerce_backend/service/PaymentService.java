package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.Order;
import ecommerce_backend.model.OrderStatusEvent;
import ecommerce_backend.model.WebhookEvent;
import ecommerce_backend.repository.OrderRepository;
import ecommerce_backend.repository.WebhookEventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Online payments. An order is only ever marked PAID here, and only after the server itself has
 * verified the Razorpay signature (checkout) or the webhook signature + the payment details fetched from Razorpay.
 */
@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private static final Pattern EVENT = Pattern.compile("\"event\"\\s*:\\s*\"([a-z_.]+)\"");
    private static final Pattern PAYMENT_ID = Pattern.compile("\"id\"\\s*:\\s*\"(pay_[A-Za-z0-9]+)\"");
    private static final Pattern PAYMENT_REF = Pattern.compile("\"payment_id\"\\s*:\\s*\"(pay_[A-Za-z0-9]+)\"");
    private static final Pattern ORDER_REF = Pattern.compile("\"order_id\"\\s*:\\s*\"(order_[A-Za-z0-9]+)\"");

    private final RazorpayService razorpay;
    private final OrderRepository orderRepository;
    private final WebhookEventRepository webhookEvents;
    private final NotificationService notifications;
    private final OrderItemLookup items;
    private final MongoTemplate mongoTemplate;

    public PaymentService(RazorpayService razorpay,
                          OrderRepository orderRepository,
                          WebhookEventRepository webhookEvents,
                          NotificationService notifications,
                          OrderItemLookup items,
                          MongoTemplate mongoTemplate) {
        this.razorpay = razorpay;
        this.orderRepository = orderRepository;
        this.webhookEvents = webhookEvents;
        this.notifications = notifications;
        this.items = items;
        this.mongoTemplate = mongoTemplate;
    }

    public static long toPaise(Double amount) {
        return BigDecimal.valueOf(amount == null ? 0 : amount).multiply(BigDecimal.valueOf(100)).setScale(0, RoundingMode.HALF_UP).longValueExact();
    }

    public Map<String, Object> publicConfig() {
        Map<String, Object> config = new LinkedHashMap<>();
        config.put("enabled", razorpay.isConfigured());
        if (razorpay.isConfigured()) {
            config.put("keyId", razorpay.getKeyId());
            config.put("mode", razorpay.mode());
        }
        return config;
    }

    // ------------------------------------------------------------------ checkout flow

    /** Creates (or re-uses) the Razorpay order for an unpaid order. The amount always comes from our database. */
    public Map<String, Object> createRazorpayOrder(String userId, String orderId) {
        Order order = ownedOrder(userId, orderId);

        if (!Order.ONLINE.equals(order.getPaymentMethod())
                || !Order.PENDING_PAYMENT.equals(order.getStatus())
                || !Order.PAY_PENDING.equals(order.getPaymentStatus())) {
            throw ApiException.conflict("This order is not waiting for an online payment");
        }

        if (order.getRazorpayOrderId() == null) {
            Map<String, Object> created = razorpay.createOrder(toPaise(order.getTotalAmount()), order.getId(), Map.of("orderId", order.getId()));
            Object id = created == null ? null : created.get("id");

            if (id == null) {
                throw ApiException.unavailable("The payment gateway did not return an order. Please try again.");
            }

            // Only set if nobody else did meanwhile (double click) - then re-read the winner's value.
            mongoTemplate.updateFirst(
                    new Query(Criteria.where("id").is(order.getId()).and("razorpayOrderId").is(null)),
                    new Update().set("razorpayOrderId", String.valueOf(id)), Order.class);
            order = orderRepository.findById(order.getId()).orElseThrow(() -> ApiException.notFound("Order not found"));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("keyId", razorpay.getKeyId());
        result.put("razorpayOrderId", order.getRazorpayOrderId());
        result.put("amount", toPaise(order.getTotalAmount()));
        result.put("currency", "INR");
        result.put("orderId", order.getId());
        result.put("name", order.getCustomerName());
        result.put("email", order.getEmail());
        result.put("phone", order.getPhone());
        return result;
    }

    /** Called by the browser after Checkout succeeds. Nothing is trusted until the signature matches. */
    public Order verifyCheckout(String userId, String orderId, String razorpayOrderId, String paymentId, String signature) {
        Order order = ownedOrder(userId, orderId);

        if (order.getRazorpayOrderId() == null || !order.getRazorpayOrderId().equals(razorpayOrderId)) {
            throw ApiException.badRequest("Payment details do not match this order");
        }

        if (!razorpay.verifyPaymentSignature(razorpayOrderId, paymentId, signature)) {
            log.warn("Invalid Razorpay signature for order {}", orderId);
            throw ApiException.badRequest("Payment could not be verified. If money was deducted it will be refunded automatically.");
        }

        return markPaid(order.getId(), paymentId);
    }

    /**
     * Idempotent: the first caller flips the order to PAID atomically, every later caller (a repeated verify call,
     * the webhook) sees it is already paid and changes nothing.
     */
    public Order markPaid(String orderId, String paymentId) {
        Instant now = Instant.now();

        Query query = new Query(Criteria.where("id").is(orderId)
                .and("status").is(Order.PENDING_PAYMENT)
                .and("paymentStatus").is(Order.PAY_PENDING));

        Update update = new Update()
                .set("paymentStatus", Order.PAY_PAID)
                .set("razorpayPaymentId", paymentId)
                .set("status", Order.PLACED)
                .push("history", new OrderStatusEvent(Order.PLACED, now));

        long modified = mongoTemplate.updateFirst(query, update, Order.class).getModifiedCount();

        Order order = orderRepository.findById(orderId).orElseThrow(() -> ApiException.notFound("Order not found"));

        if (modified == 1) {
            notifications.paymentReceived(order);
            notifications.orderPlaced(order, items.forOrder(orderId));
            return order;
        }

        if (Order.PAY_PAID.equals(order.getPaymentStatus())) {
            return order; // already processed
        }

        if (Order.CANCELLED.equals(order.getStatus()) && order.getRazorpayPaymentId() == null) {
            // The customer paid after the order had been cancelled/expired: give the money back automatically.
            order.setPaymentStatus(Order.PAY_PAID);
            order.setRazorpayPaymentId(paymentId);
            orderRepository.save(order);
            return refundOrder(order, order.getTotalAmount(), "Payment received after the order was cancelled");
        }

        return order;
    }

    // ------------------------------------------------------------------ webhook

    public enum WebhookResult { PROCESSED, DUPLICATE, IGNORED, BAD_SIGNATURE, NOT_CONFIGURED }

    public WebhookResult handleWebhook(String rawBody, String signature, String eventId) {
        if (!razorpay.isWebhookConfigured()) {
            return WebhookResult.NOT_CONFIGURED;
        }
        if (!razorpay.verifyWebhookSignature(rawBody, signature)) {
            return WebhookResult.BAD_SIGNATURE;
        }

        if (eventId != null && !eventId.isBlank()) {
            if (webhookEvents.existsById(eventId)) {
                return WebhookResult.DUPLICATE;
            }
        }

        String event = firstGroup(EVENT, rawBody);
        WebhookResult result = WebhookResult.IGNORED;

        switch (event == null ? "" : event) {
            case "payment.captured", "order.paid" -> {
                String paymentId = firstGroup(PAYMENT_ID, rawBody);
                String razorpayOrderId = firstGroup(ORDER_REF, rawBody);
                if (paymentId != null && razorpayOrderId != null) {
                    confirmCaptured(paymentId, razorpayOrderId);
                    result = WebhookResult.PROCESSED;
                }
            }
            case "payment.failed" -> {
                String razorpayOrderId = firstGroup(ORDER_REF, rawBody);
                Order order = razorpayOrderId == null ? null : orderRepository.findByRazorpayOrderId(razorpayOrderId);
                if (order != null && Order.PENDING_PAYMENT.equals(order.getStatus())) {
                    notifications.notifyUser(order.getUserId(), "PAYMENT", "Payment failed",
                            "Your payment for order #" + order.getId() + " did not go through. You can try again from your orders page.", "/orders/" + order.getId());
                }
                result = WebhookResult.PROCESSED;
            }
            case "refund.processed", "refund.failed" -> {
                String paymentId = firstGroup(PAYMENT_REF, rawBody);
                Order order = paymentId == null ? null : orderRepository.findFirstByRazorpayPaymentId(paymentId);
                if (order != null) {
                    order.setRefundStatus(event.equals("refund.processed") ? Order.REFUND_PROCESSED : Order.REFUND_FAILED);
                    orderRepository.save(order);
                    notifications.refundUpdated(order);
                    result = WebhookResult.PROCESSED;
                }
            }
            default -> {
            }
        }

        if (eventId != null && !eventId.isBlank()) {
            WebhookEvent record = new WebhookEvent();
            record.setId(eventId);
            record.setEventId(eventId);
            record.setEvent(event);
            record.setReceivedAt(Instant.now());
            webhookEvents.save(record);
        }

        return result;
    }

    /** The webhook body is only used to find ids: the real amount/status are re-read from Razorpay. */
    private void confirmCaptured(String paymentId, String razorpayOrderId) {
        Order order = orderRepository.findByRazorpayOrderId(razorpayOrderId);

        if (order == null) {
            log.warn("Webhook for unknown Razorpay order");
            return;
        }

        Map<String, Object> payment = razorpay.fetchPayment(paymentId);
        String status = String.valueOf(payment.get("status"));
        Object amount = payment.get("amount");
        boolean amountMatches = amount instanceof Number n && n.longValue() == toPaise(order.getTotalAmount());
        boolean orderMatches = razorpayOrderId.equals(String.valueOf(payment.get("order_id")));

        if (!"captured".equals(status) || !amountMatches || !orderMatches) {
            log.warn("Webhook payment did not match order {} (status={})", order.getId(), status);
            return;
        }

        markPaid(order.getId(), paymentId);
    }

    private static String firstGroup(Pattern pattern, String text) {
        Matcher matcher = pattern.matcher(text);
        return matcher.find() ? matcher.group(1) : null;
    }

    // ------------------------------------------------------------------ refunds

    /** Starts a refund. Safe to call twice: an order is never refunded a second time. */
    public Order refundOrder(Order order, double amount, String reason) {
        if (Order.REFUND_PROCESSED.equals(order.getRefundStatus()) || Order.REFUND_PENDING.equals(order.getRefundStatus())) {
            return order;
        }

        boolean paid = Order.PAY_PAID.equals(order.getPaymentStatus());
        if (!paid) {
            return order; // nothing was collected, so nothing to refund
        }

        order.setRefundAmount(amount);

        if (Order.ONLINE.equals(order.getPaymentMethod()) && order.getRazorpayPaymentId() != null && razorpay.isConfigured()) {
            try {
                Map<String, Object> response = razorpay.refund(order.getRazorpayPaymentId(), toPaise(amount), order.getId());
                order.setRefundId(response == null ? null : String.valueOf(response.get("id")));
                boolean done = response != null && "processed".equals(String.valueOf(response.get("status")));
                order.setRefundStatus(done ? Order.REFUND_PROCESSED : Order.REFUND_PENDING);
            } catch (RuntimeException e) {
                log.warn("Refund for order {} failed ({}): {}", order.getId(), reason, e.getMessage());
                order.setRefundStatus(Order.REFUND_FAILED);
            }
        } else {
            // Cash on delivery (or no gateway): the shop has to pay the customer back by hand.
            order.setRefundStatus(Order.REFUND_MANUAL);
        }

        Order saved = orderRepository.save(order);
        notifications.refundUpdated(saved);
        return saved;
    }

    /** Admin marks a manual refund (cash/bank transfer) as done, or retries a failed gateway refund. */
    public Order setManualRefundStatus(String orderId, String status) {
        Order order = orderRepository.findById(orderId).orElseThrow(() -> ApiException.notFound("Order not found"));

        if (order.getRefundStatus() == null) {
            throw ApiException.conflict("This order has no refund");
        }
        if (!Order.REFUND_PROCESSED.equals(status)) {
            throw ApiException.badRequest("Only PROCESSED can be set manually");
        }
        if (Order.ONLINE.equals(order.getPaymentMethod()) && !Order.REFUND_MANUAL.equals(order.getRefundStatus())) {
            throw ApiException.conflict("Gateway refunds update automatically");
        }

        order.setRefundStatus(Order.REFUND_PROCESSED);
        Order saved = orderRepository.save(order);
        notifications.refundUpdated(saved);
        return saved;
    }

    private Order ownedOrder(String userId, String orderId) {
        Order order = orderRepository.findById(orderId).orElseThrow(() -> ApiException.notFound("Order not found"));
        if (!userId.equals(order.getUserId())) {
            throw ApiException.notFound("Order not found");
        }
        return order;
    }
}
