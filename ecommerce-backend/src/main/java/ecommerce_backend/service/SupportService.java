package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.SupportTicket;
import ecommerce_backend.repository.SupportTicketRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Contact-us messages and support tickets. */
@Service
public class SupportService {

    private final SupportTicketRepository repository;
    private final EmailService emailService;
    private final NotificationService notifications;
    private final RateLimiter rateLimiter;
    private final String adminNotify;

    public SupportService(SupportTicketRepository repository, EmailService emailService, NotificationService notifications,
                          RateLimiter rateLimiter, @Value("${app.mail.admin-notify:}") String adminNotify) {
        this.repository = repository;
        this.emailService = emailService;
        this.notifications = notifications;
        this.rateLimiter = rateLimiter;
        this.adminNotify = adminNotify == null ? "" : adminNotify.trim();
    }

    private static final Comparator<SupportTicket> NEWEST =
            Comparator.comparing(SupportTicket::getUpdatedAt, Comparator.nullsFirst(Comparator.<Instant>naturalOrder())).reversed();

    /** Used by the public Contact Us form (userId is null) and by logged-in customers. */
    public SupportTicket create(String userId, String name, String email, String subject, String message, String ip) {
        rateLimiter.check("contact:" + ip, 5, Duration.ofHours(1));

        SupportTicket ticket = new SupportTicket();
        ticket.setUserId(userId);
        ticket.setName(name.trim());
        ticket.setEmail(UserService.normalizeEmail(email));
        ticket.setSubject(subject.trim());
        ticket.setMessage(message.trim());
        ticket.setStatus(SupportTicket.OPEN);
        ticket.setCreatedAt(Instant.now());
        ticket.setUpdatedAt(ticket.getCreatedAt());

        SupportTicket saved = repository.save(ticket);

        emailService.sendAsync(saved.getEmail(), "We received your message", EmailTemplates.contactReceived(saved.getName()));
        if (!adminNotify.isEmpty()) {
            emailService.sendAsync(adminNotify, "New support message: " + saved.getSubject(),
                    "<p>From: " + org.springframework.web.util.HtmlUtils.htmlEscape(saved.getName() + " <" + saved.getEmail() + ">")
                            + "</p><p>" + org.springframework.web.util.HtmlUtils.htmlEscape(saved.getMessage()) + "</p>");
        }
        return saved;
    }

    public List<SupportTicket> mine(String userId) {
        return repository.findByUserId(userId).stream().sorted(NEWEST).toList();
    }

    public SupportTicket getMine(String userId, String id) {
        SupportTicket ticket = repository.findById(id).orElseThrow(() -> ApiException.notFound("Ticket not found"));
        if (!userId.equals(ticket.getUserId())) {
            throw ApiException.notFound("Ticket not found");
        }
        return ticket;
    }

    public SupportTicket customerReply(String userId, String id, String message) {
        SupportTicket ticket = getMine(userId, id);
        addReply(ticket, "CUSTOMER", message);
        ticket.setStatus(SupportTicket.OPEN);
        return repository.save(ticket);
    }

    // ------------------------------------------------------------- admin

    public List<SupportTicket> all() {
        return repository.findAll().stream().sorted(NEWEST).toList();
    }

    public SupportTicket adminReply(String id, String message) {
        SupportTicket ticket = repository.findById(id).orElseThrow(() -> ApiException.notFound("Ticket not found"));
        addReply(ticket, "SUPPORT", message);
        ticket.setStatus(SupportTicket.IN_PROGRESS);
        SupportTicket saved = repository.save(ticket);

        notifications.notifyUser(saved.getUserId(), "SUPPORT", "Support replied", "We replied to: " + saved.getSubject(), "/support");
        emailService.sendAsync(saved.getEmail(), "Re: " + saved.getSubject(),
                "<p>" + org.springframework.web.util.HtmlUtils.htmlEscape(message.trim()) + "</p><p>- SKP Shopping Support</p>");
        return saved;
    }

    public SupportTicket setStatus(String id, String status) {
        SupportTicket ticket = repository.findById(id).orElseThrow(() -> ApiException.notFound("Ticket not found"));
        String wanted = status == null ? "" : status.trim().toUpperCase();

        if (!List.of(SupportTicket.OPEN, SupportTicket.IN_PROGRESS, SupportTicket.RESOLVED).contains(wanted)) {
            throw ApiException.badRequest("Unknown status");
        }

        ticket.setStatus(wanted);
        ticket.setUpdatedAt(Instant.now());
        return repository.save(ticket);
    }

    private void addReply(SupportTicket ticket, String by, String message) {
        if (ticket.getReplies() == null) {
            ticket.setReplies(new ArrayList<>());
        }
        ticket.getReplies().add(new SupportTicket.TicketReply(by, message.trim(), Instant.now()));
        ticket.setUpdatedAt(Instant.now());
    }
}
