package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.Order;
import ecommerce_backend.model.OrderItem;
import ecommerce_backend.model.OrderStatusEvent;
import ecommerce_backend.model.ReturnRequest;
import ecommerce_backend.repository.OrderItemRepository;
import ecommerce_backend.repository.OrderRepository;
import ecommerce_backend.repository.ReturnRequestRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Return and replacement requests for delivered orders, and the admin steps that follow. */
@Service
public class ReturnService {

    /** Allowed admin moves. RETURN ends in REFUNDED, REPLACEMENT ends in REPLACED. */
    private static final Map<String, Set<String>> FLOW = Map.of(
            ReturnRequest.REQUESTED, Set.of(ReturnRequest.APPROVED, ReturnRequest.REJECTED),
            ReturnRequest.APPROVED, Set.of(ReturnRequest.RECEIVED),
            ReturnRequest.RECEIVED, Set.of(ReturnRequest.REFUNDED, ReturnRequest.REPLACED)
    );

    private final ReturnRequestRepository repository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final PaymentService paymentService;
    private final NotificationService notifications;
    private final MongoTemplate mongoTemplate;
    private final int windowDays;

    public ReturnService(ReturnRequestRepository repository,
                         OrderRepository orderRepository,
                         OrderItemRepository orderItemRepository,
                         PaymentService paymentService,
                         NotificationService notifications,
                         MongoTemplate mongoTemplate,
                         @Value("${app.shop.return-window-days:7}") int windowDays) {
        this.repository = repository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.paymentService = paymentService;
        this.notifications = notifications;
        this.mongoTemplate = mongoTemplate;
        this.windowDays = windowDays;
    }

    /** Pure rule, easy to unit test: delivered, and still inside the return window. */
    public static boolean withinWindow(Instant deliveredAt, Instant now, int windowDays) {
        return deliveredAt != null && !now.isAfter(deliveredAt.plus(Duration.ofDays(windowDays)));
    }

    static Instant deliveredAt(Order order) {
        if (order.getHistory() != null) {
            for (OrderStatusEvent event : order.getHistory()) {
                if (Order.DELIVERED.equals(event.status()) && event.at() != null) {
                    return event.at();
                }
            }
        }
        return null;
    }

    public ReturnRequest create(String userId, String orderId, String type, String reason, String details) {
        Order order = orderRepository.findById(orderId).orElseThrow(() -> ApiException.notFound("Order not found"));

        if (!userId.equals(order.getUserId())) {
            throw ApiException.notFound("Order not found");
        }
        if (!Order.DELIVERED.equals(order.getStatus())) {
            throw ApiException.conflict("Returns are only possible after the order is delivered");
        }
        if (!withinWindow(deliveredAt(order), Instant.now(), windowDays)) {
            throw ApiException.conflict("The " + windowDays + " day return window for this order has ended");
        }

        boolean active = repository.findByOrderId(orderId).stream().anyMatch(r -> !ReturnRequest.REJECTED.equals(r.getStatus()));
        if (active) {
            throw ApiException.conflict("A return or replacement request already exists for this order");
        }

        ReturnRequest request = new ReturnRequest();
        request.setOrderId(orderId);
        request.setUserId(userId);
        request.setCustomerName(order.getCustomerName());
        request.setType(type);
        request.setReason(reason.trim());
        request.setDetails(details == null ? null : details.trim());
        request.setStatus(ReturnRequest.REQUESTED);
        request.setRestock(true);
        request.setCreatedAt(Instant.now());
        request.setUpdatedAt(request.getCreatedAt());

        ReturnRequest saved = repository.save(request);
        notifications.returnUpdated(order, saved);
        return saved;
    }

    public List<ReturnRequest> mine(String userId) {
        return repository.findByUserId(userId).stream().sorted(NEWEST).toList();
    }

    public List<ReturnRequest> all() {
        return repository.findAll().stream().sorted(NEWEST).toList();
    }

    private static final Comparator<ReturnRequest> NEWEST =
            Comparator.comparing(ReturnRequest::getCreatedAt, Comparator.nullsFirst(Comparator.<Instant>naturalOrder())).reversed();

    /** Admin: moves a request forward. Refunds and replacement stock are handled here, on the server. */
    public ReturnRequest updateStatus(String id, String target, String adminNote, Boolean restock) {
        ReturnRequest request = repository.findById(id).orElseThrow(() -> ApiException.notFound("Request not found"));
        String wanted = target == null ? "" : target.trim().toUpperCase();

        if (!FLOW.getOrDefault(request.getStatus(), Set.of()).contains(wanted)) {
            throw ApiException.conflict("A request that is " + request.getStatus() + " cannot be changed to " + wanted);
        }
        if (ReturnRequest.REFUNDED.equals(wanted) && !ReturnRequest.RETURN.equals(request.getType())) {
            throw ApiException.badRequest("Only return requests can be refunded; use REPLACED for a replacement");
        }
        if (ReturnRequest.REPLACED.equals(wanted) && !ReturnRequest.REPLACEMENT.equals(request.getType())) {
            throw ApiException.badRequest("Only replacement requests can be marked REPLACED; use REFUNDED for a return");
        }

        Order order = orderRepository.findById(request.getOrderId()).orElseThrow(() -> ApiException.notFound("Order not found"));
        List<OrderItem> items = orderItemRepository.findByOrderId(order.getId());

        if (restock != null) {
            request.setRestock(restock);
        }

        if (ReturnRequest.RECEIVED.equals(wanted) && ReturnRequest.RETURN.equals(request.getType()) && request.isRestock()) {
            for (OrderItem item : items) {
                mongoTemplate.updateFirst(new Query(Criteria.where("id").is(item.getProductId()).and("stock").ne(null)),
                        new Update().inc("stock", item.getQuantity()), ecommerce_backend.model.Product.class);
            }
        }

        if (ReturnRequest.REPLACED.equals(wanted)) {
            // The replacement item leaves the warehouse: take it from stock (never below zero).
            for (OrderItem item : items) {
                ecommerce_backend.model.Product updated = mongoTemplate.findAndModify(
                        new Query(Criteria.where("id").is(item.getProductId()).and("stock").gte(item.getQuantity())),
                        new Update().inc("stock", -item.getQuantity()),
                        FindAndModifyOptions.options().returnNew(true), ecommerce_backend.model.Product.class);
                boolean untracked = mongoTemplate.exists(new Query(Criteria.where("id").is(item.getProductId()).and("stock").is(null)),
                        ecommerce_backend.model.Product.class);
                if (updated == null && !untracked) {
                    throw ApiException.conflict("Not enough stock to send the replacement for " + item.getProductName());
                }
            }
        }

        if (ReturnRequest.REFUNDED.equals(wanted)) {
            double amount = order.getTotalAmount() == null ? 0 : order.getTotalAmount();
            order = paymentService.refundOrder(order, amount, "Return approved");
            request.setRefundAmount(amount);
        }

        request.setStatus(wanted);
        request.setAdminNote(adminNote == null || adminNote.isBlank() ? request.getAdminNote() : adminNote.trim());
        request.setUpdatedAt(Instant.now());

        ReturnRequest saved = repository.save(request);
        notifications.returnUpdated(order, saved);
        return saved;
    }
}
