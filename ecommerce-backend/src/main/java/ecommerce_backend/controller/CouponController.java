package ecommerce_backend.controller;

import ecommerce_backend.dto.CouponRequest;
import ecommerce_backend.dto.PriceQuote;
import ecommerce_backend.dto.QuoteRequest;
import ecommerce_backend.model.Coupon;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.CouponService;
import ecommerce_backend.service.OrderService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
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
public class CouponController {

    public record ApplyRequest(@NotBlank(message = "Enter a coupon code") String code) {
    }

    private final CouponService couponService;
    private final OrderService orderService;

    public CouponController(CouponService couponService, OrderService orderService) {
        this.couponService = couponService;
        this.orderService = orderService;
    }

    /** Public offers shown on the website (code + description only). */
    @GetMapping("/coupons/public")
    public List<Map<String, Object>> publicOffers() {
        return couponService.publicOffers().stream()
                .map(c -> Map.<String, Object>of(
                        "code", c.getCode(),
                        "description", c.getDescription() == null ? "" : c.getDescription(),
                        "type", c.getType(),
                        "value", c.getValue(),
                        "minOrderAmount", c.getMinOrderAmount() == null ? 0 : c.getMinOrderAmount()))
                .toList();
    }

    /** Checks a coupon against the logged-in user's cart and returns the server-calculated price. */
    @PostMapping("/coupons/apply")
    public PriceQuote apply(@Valid @RequestBody ApplyRequest request) {
        return orderService.quote(SecurityUtils.currentUserId(), request.code());
    }

    // ------------------------------------------------------------- admin

    @GetMapping("/admin/coupons")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Coupon> list() {
        return couponService.listAll();
    }

    @PostMapping("/admin/coupons")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public Coupon create(@Valid @RequestBody CouponRequest request) {
        return couponService.create(request);
    }

    @PutMapping("/admin/coupons/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Coupon update(@PathVariable String id, @Valid @RequestBody CouponRequest request) {
        return couponService.update(id, request);
    }

    @DeleteMapping("/admin/coupons/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        couponService.delete(id);
    }
}
