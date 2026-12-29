package ecommerce_backend.controller;

import ecommerce_backend.model.Order;
import ecommerce_backend.model.ReturnRequest;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.PaymentService;
import ecommerce_backend.service.ReturnService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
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

@RestController
@RequestMapping("/api")
public class ReturnController {

    public record CreateRequest(
            @NotBlank(message = "Order id is required") String orderId,
            @NotBlank(message = "Choose RETURN or REPLACEMENT")
            @Pattern(regexp = "^(RETURN|REPLACEMENT)$", message = "Type must be RETURN or REPLACEMENT") String type,
            @NotBlank(message = "Please tell us the reason") @Size(max = 120, message = "Reason is too long") String reason,
            @Size(max = 1000, message = "Details are too long") String details) {
    }

    public record AdminUpdate(
            @NotBlank(message = "Status is required") String status,
            @Size(max = 500, message = "Note is too long") String adminNote,
            Boolean restock) {
    }

    public record RefundUpdate(@NotBlank(message = "Status is required") String status) {
    }

    private final ReturnService returnService;
    private final PaymentService paymentService;

    public ReturnController(ReturnService returnService, PaymentService paymentService) {
        this.returnService = returnService;
        this.paymentService = paymentService;
    }

    @PostMapping("/returns")
    @ResponseStatus(HttpStatus.CREATED)
    public ReturnRequest create(@Valid @RequestBody CreateRequest request) {
        return returnService.create(SecurityUtils.currentUserId(), request.orderId(), request.type(), request.reason(), request.details());
    }

    @GetMapping("/returns/my")
    public List<ReturnRequest> mine() {
        return returnService.mine(SecurityUtils.currentUserId());
    }

    @GetMapping("/admin/returns")
    @PreAuthorize("hasRole('ADMIN')")
    public List<ReturnRequest> all() {
        return returnService.all();
    }

    @PutMapping("/admin/returns/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ReturnRequest update(@PathVariable String id, @Valid @RequestBody AdminUpdate request) {
        return returnService.updateStatus(id, request.status(), request.adminNote(), request.restock());
    }

    /** Admin confirms that a manual (cash / bank transfer) refund has been paid. */
    @PutMapping("/admin/orders/{orderId}/refund")
    @PreAuthorize("hasRole('ADMIN')")
    public Order refund(@PathVariable String orderId, @Valid @RequestBody RefundUpdate request) {
        return paymentService.setManualRefundStatus(orderId, request.status().trim().toUpperCase());
    }
}
