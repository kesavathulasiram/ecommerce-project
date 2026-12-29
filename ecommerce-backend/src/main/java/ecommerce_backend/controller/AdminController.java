package ecommerce_backend.controller;

import ecommerce_backend.model.InventoryLog;
import ecommerce_backend.model.Product;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.AdminService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** Every method here is admin-only on the server (class-level check), not just hidden in the website. */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    public record StockRequest(
            @NotNull(message = "Stock is required") @Min(value = 0, message = "Stock cannot be negative") @Max(value = 1000000, message = "Stock is too large") Integer stock,
            @Size(max = 200, message = "Reason is too long") String reason) {
    }

    public record RenameRequest(
            @NotBlank(message = "Current name is required") String from,
            @NotBlank(message = "New name is required") @Size(max = 60, message = "Name is too long") String to) {
    }

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/inventory")
    public List<Map<String, Object>> inventory(@RequestParam(required = false) Integer threshold,
                                               @RequestParam(defaultValue = "false") boolean alertsOnly) {
        return adminService.inventory(threshold, alertsOnly);
    }

    @PutMapping("/inventory/{productId}")
    public Product setStock(@PathVariable String productId, @Valid @RequestBody StockRequest request) {
        return adminService.setStock(productId, request.stock(), request.reason(), SecurityUtils.currentUserId());
    }

    @GetMapping("/inventory/log")
    public List<InventoryLog> inventoryLog() {
        return adminService.inventoryLog();
    }

    @GetMapping("/categories")
    public List<Map<String, Object>> categories() {
        return adminService.categories();
    }

    @PutMapping("/categories/rename")
    public Map<String, Long> rename(@Valid @RequestBody RenameRequest request) {
        return Map.of("updated", adminService.renameCategory(request.from(), request.to()));
    }

    @GetMapping("/customers")
    public List<Map<String, Object>> customers() {
        return adminService.customers();
    }

    @GetMapping("/reports")
    public Map<String, Object> report(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return adminService.report(from, to);
    }
}
