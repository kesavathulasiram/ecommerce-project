package ecommerce_backend.controller;

import ecommerce_backend.model.SupportTicket;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.SupportService;
import ecommerce_backend.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class SupportController {

    public record ContactRequest(
            @NotBlank(message = "Name is required") @Size(max = 80, message = "Name is too long") String name,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email address") @Size(max = 120, message = "Email is too long") String email,
            @NotBlank(message = "Subject is required") @Size(max = 120, message = "Subject is too long") String subject,
            @NotBlank(message = "Message is required") @Size(min = 10, max = 2000, message = "Message must be 10 to 2000 characters") String message) {
    }

    public record TicketRequest(
            @NotBlank(message = "Subject is required") @Size(max = 120, message = "Subject is too long") String subject,
            @NotBlank(message = "Message is required") @Size(min = 10, max = 2000, message = "Message must be 10 to 2000 characters") String message) {
    }

    public record ReplyRequest(@NotBlank(message = "Message is required") @Size(max = 2000, message = "Message is too long") String message) {
    }

    public record StatusRequest(@NotBlank(message = "Status is required") String status) {
    }

    private final SupportService supportService;
    private final UserService userService;

    public SupportController(SupportService supportService, UserService userService) {
        this.supportService = supportService;
        this.userService = userService;
    }

    /** Public Contact Us form. */
    @PostMapping("/contact")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> contact(@Valid @RequestBody ContactRequest request, HttpServletRequest http) {
        supportService.create(null, request.name(), request.email(), request.subject(), request.message(), http.getRemoteAddr());
        return Map.of("message", "Thank you! We received your message and will reply by email.");
    }

    @PostMapping("/support/tickets")
    @ResponseStatus(HttpStatus.CREATED)
    public SupportTicket create(@Valid @RequestBody TicketRequest request, HttpServletRequest http) {
        String userId = SecurityUtils.currentUserId();
        var user = userService.getById(userId);
        return supportService.create(userId, user.getName(), user.getEmail(), request.subject(), request.message(), http.getRemoteAddr());
    }

    @GetMapping("/support/tickets")
    public List<SupportTicket> mine() {
        return supportService.mine(SecurityUtils.currentUserId());
    }

    @PostMapping("/support/tickets/{id}/reply")
    public SupportTicket reply(@PathVariable String id, @Valid @RequestBody ReplyRequest request) {
        return supportService.customerReply(SecurityUtils.currentUserId(), id, request.message());
    }

    @GetMapping("/admin/support")
    @PreAuthorize("hasRole('ADMIN')")
    public List<SupportTicket> all() {
        return supportService.all();
    }

    @PostMapping("/admin/support/{id}/reply")
    @PreAuthorize("hasRole('ADMIN')")
    public SupportTicket adminReply(@PathVariable String id, @Valid @RequestBody ReplyRequest request) {
        return supportService.adminReply(id, request.message());
    }

    @PutMapping("/admin/support/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public SupportTicket status(@PathVariable String id, @Valid @RequestBody StatusRequest request) {
        return supportService.setStatus(id, request.status());
    }
}
