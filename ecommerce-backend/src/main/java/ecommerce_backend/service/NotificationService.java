package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.Notification;
import ecommerce_backend.model.Order;
import ecommerce_backend.model.OrderItem;
import ecommerce_backend.model.ReturnRequest;
import ecommerce_backend.repository.NotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

/** In-app notifications plus the matching emails. A failing email never breaks the main action. */
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository repository;
    private final EmailService emailService;

    public NotificationService(NotificationRepository repository, EmailService emailService) {
        this.repository = repository;
        this.emailService = emailService;
    }

    public static String money(Double amount) {
        return String.format(Locale.ENGLISH, "Rs. %.2f", amount == null ? 0.0 : amount);
    }

    public void notifyUser(String userId, String type, String title, String message, String link) {
        if (userId == null) {
            return;
        }
        try {
            Notification n = new Notification();
            n.setUserId(userId);
            n.setType(type);
            n.setTitle(title);
            n.setMessage(message);
            n.setLink(link);
            n.setCreatedAt(Instant.now());
            repository.save(n);
        } catch (RuntimeException e) {
            log.warn("Could not save notification: {}", e.getMessage());
        }
    }

    private String orderLink(Order order) {
        return emailService.link("/orders/" + order.getId());
    }

    public void orderPlaced(Order order, List<OrderItem> items) {
        notifyUser(order.getUserId(), "ORDER", "Order placed", "Your order #" + order.getId() + " has been placed.", "/orders/" + order.getId());

        List<String> lines = items.stream()
                .map(i -> i.getQuantity() + " x " + i.getProductName() + " (" + money(i.getPrice()) + ")")
                .toList();
        String payment = Order.ONLINE.equals(order.getPaymentMethod()) ? "Paid online" : "Cash on delivery";

        emailService.sendAsync(order.getEmail(), "Your SKP Shopping order #" + order.getId(),
                EmailTemplates.orderConfirmation(order.getCustomerName(), order.getId(), money(order.getTotalAmount()), payment, lines, orderLink(order)));
    }

    public void paymentReceived(Order order) {
        notifyUser(order.getUserId(), "PAYMENT", "Payment received", "We received " + money(order.getTotalAmount()) + " for order #" + order.getId() + ".", "/orders/" + order.getId());
        emailService.sendAsync(order.getEmail(), "Payment received for order #" + order.getId(),
                EmailTemplates.paymentConfirmation(order.getCustomerName(), order.getId(), money(order.getTotalAmount()), order.getRazorpayPaymentId(), orderLink(order)));
    }

    public void orderStatusChanged(Order order) {
        notifyUser(order.getUserId(), "ORDER", "Order " + order.getStatus().toLowerCase().replace('_', ' '),
                "Order #" + order.getId() + " is now " + order.getStatus().replace('_', ' ') + ".", "/orders/" + order.getId());
        emailService.sendAsync(order.getEmail(), "Order #" + order.getId() + " is " + order.getStatus().toLowerCase().replace('_', ' '),
                EmailTemplates.orderStatus(order.getCustomerName(), order.getId(), order.getStatus(), orderLink(order)));
    }

    public void returnUpdated(Order order, ReturnRequest request) {
        String type = request.getType().substring(0, 1) + request.getType().substring(1).toLowerCase();
        notifyUser(order.getUserId(), "RETURN", type + " request " + request.getStatus().toLowerCase().replace('_', ' '),
                "Your " + type.toLowerCase() + " request for order #" + order.getId() + " is " + request.getStatus().replace('_', ' ') + ".", "/orders/" + order.getId());
        emailService.sendAsync(order.getEmail(), type + " request update for order #" + order.getId(),
                EmailTemplates.returnUpdate(order.getCustomerName(), order.getId(), type, request.getStatus(), request.getAdminNote(), orderLink(order)));
    }

    public void refundUpdated(Order order) {
        if (order.getRefundStatus() == null) {
            return;
        }
        notifyUser(order.getUserId(), "REFUND", "Refund " + order.getRefundStatus().toLowerCase().replace('_', ' '),
                "Refund of " + money(order.getRefundAmount()) + " for order #" + order.getId() + ": " + order.getRefundStatus().replace('_', ' ') + ".", "/orders/" + order.getId());
        emailService.sendAsync(order.getEmail(), "Refund update for order #" + order.getId(),
                EmailTemplates.refundUpdate(order.getCustomerName(), order.getId(), money(order.getRefundAmount()), order.getRefundStatus(), orderLink(order)));
    }

    // ----------------------------------------------------------- inbox for the customer

    public List<Notification> mine(String userId) {
        return repository.findByUserIdOrderByCreatedAtDesc(userId).stream().limit(100).toList();
    }

    public long unreadCount(String userId) {
        return repository.countByUserIdAndReadFalse(userId);
    }

    public void markRead(String userId, String id) {
        Notification n = repository.findById(id).orElseThrow(() -> ApiException.notFound("Notification not found"));
        if (!userId.equals(n.getUserId())) {
            throw ApiException.notFound("Notification not found");
        }
        n.setRead(true);
        repository.save(n);
    }

    public void markAllRead(String userId) {
        List<Notification> unread = repository.findByUserIdOrderByCreatedAtDesc(userId).stream().filter(n -> !n.isRead()).toList();
        unread.forEach(n -> n.setRead(true));
        repository.saveAll(unread);
    }
}
