package ecommerce_backend.service;

import ecommerce_backend.dto.AddressRequest;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.Coupon;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Pure unit tests (no database, no network) for the business rules. */
class BusinessRulesTest {

    // ----------------------------------------------------------------- coupons

    private static Coupon coupon(String type, double value, Double max) {
        Coupon c = new Coupon();
        c.setType(type);
        c.setValue(value);
        c.setMaxDiscount(max);
        return c;
    }

    @Test
    void percentCouponIsCappedByMaxDiscount() {
        assertEquals(200.0, CouponService.computeDiscount(coupon(Coupon.PERCENT, 10, 200.0), 5000));
        assertEquals(150.0, CouponService.computeDiscount(coupon(Coupon.PERCENT, 10, 200.0), 1500));
    }

    @Test
    void flatCouponNeverExceedsTheSubtotal() {
        assertEquals(100.0, CouponService.computeDiscount(coupon(Coupon.FLAT, 100, null), 999));
        assertEquals(50.0, CouponService.computeDiscount(coupon(Coupon.FLAT, 100, null), 50));
    }

    @Test
    void couponCodesAreNormalised() {
        assertEquals("SAVE10", CouponService.normalize("  save10 "));
        assertEquals("", CouponService.normalize(null));
    }

    // ----------------------------------------------------------------- mobile numbers

    @Test
    void indianMobileNumbersAreNormalised() {
        assertEquals("9876543210", Msg91Service.normalizeIndianMobile("9876543210"));
        assertEquals("9876543210", Msg91Service.normalizeIndianMobile("+91 98765 43210"));
        assertEquals("9876543210", Msg91Service.normalizeIndianMobile("919876543210"));
        assertEquals("9876543210", Msg91Service.normalizeIndianMobile("09876543210"));
    }

    @Test
    void invalidMobileNumbersAreRejected() {
        assertNull(Msg91Service.normalizeIndianMobile("1234567890"));   // must start with 6-9
        assertNull(Msg91Service.normalizeIndianMobile("98765"));
        assertNull(Msg91Service.normalizeIndianMobile("98765432101"));
        assertNull(Msg91Service.normalizeIndianMobile("abcdefghij"));
        assertNull(Msg91Service.normalizeIndianMobile(null));
    }

    // ----------------------------------------------------------------- addresses

    private static AddressRequest address(String state, String pincode, String country) {
        return new AddressRequest("Home", "Asha Rao", "9876543210", "12-3", "Sai Apartments", "MG Road",
                "Indiranagar", "Bengaluru", "Bengaluru Urban", state, pincode, country, false);
    }

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void aCompleteAddressPassesValidation() {
        AddressRequest ok = address("Karnataka", "560038", "India");
        assertTrue(validator.validate(ok).isEmpty());
        AddressService.validate(ok); // does not throw
    }

    @Test
    void badPincodesAreRejected() {
        assertFalse(validator.validate(address("Karnataka", "012345", "India")).isEmpty()); // starts with 0
        assertFalse(validator.validate(address("Karnataka", "56003", "India")).isEmpty());  // 5 digits
        assertFalse(validator.validate(address("Karnataka", "56003A", "India")).isEmpty());
    }

    @Test
    void unknownStatesAndForeignCountriesAreRejected() {
        assertThrows(ApiException.class, () -> AddressService.validate(address("Atlantis", "560038", "India")));
        assertThrows(ApiException.class, () -> AddressService.validate(address("Karnataka", "560038", "France")));
        AddressService.validate(address("  tamil   nadu ", "600001", "india"));
        AddressService.validate(address("Dadra & Nagar Haveli & Daman & Diu", "396210", null));
    }

    @Test
    void phoneMustBeAnIndianMobileNumber() {
        AddressRequest bad = new AddressRequest("Home", "Asha", "1234567890", "1", null, "St", "Area", "City", "Dist", "Kerala", "682001", "India", null);
        assertFalse(validator.validate(bad).isEmpty());
    }

    // ----------------------------------------------------------------- returns

    @Test
    void returnWindowIsEnforced() {
        Instant delivered = Instant.parse("2026-12-01T10:00:00Z");
        assertTrue(ReturnService.withinWindow(delivered, delivered.plus(Duration.ofDays(6)), 7));
        assertTrue(ReturnService.withinWindow(delivered, delivered.plus(Duration.ofDays(7)), 7));
        assertFalse(ReturnService.withinWindow(delivered, delivered.plus(Duration.ofDays(7)).plusSeconds(1), 7));
        assertFalse(ReturnService.withinWindow(null, delivered, 7));
    }

    // ----------------------------------------------------------------- inventory

    @Test
    void stockLevels() {
        assertEquals("OUT", AdminService.stockLevel(0, 5));
        assertEquals("LOW", AdminService.stockLevel(5, 5));
        assertEquals("OK", AdminService.stockLevel(6, 5));
        assertEquals("UNTRACKED", AdminService.stockLevel(null, 5));
    }

    // ----------------------------------------------------------------- tokens, rate limit, email

    @Test
    void sha256MatchesTheKnownVector() {
        assertEquals("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", TokenService.sha256("abc"));
    }

    @Test
    void rateLimiterBlocksAfterTheLimitAndIsPerKey() {
        RateLimiter limiter = new RateLimiter();
        for (int i = 0; i < 3; i++) {
            limiter.check("k1", 3, Duration.ofMinutes(1));
        }
        ApiException blocked = assertThrows(ApiException.class, () -> limiter.check("k1", 3, Duration.ofMinutes(1)));
        assertEquals(429, blocked.getStatus().value());
        limiter.check("k2", 3, Duration.ofMinutes(1)); // another key is unaffected
    }

    @Test
    void emailTemplatesEscapeUserText() {
        String html = EmailTemplates.verifyEmail("<script>alert(1)</script>", "https://example.com/verify?token=abc");
        assertFalse(html.contains("<script>"));
        assertTrue(html.contains("&lt;script&gt;"));
        assertTrue(html.contains("https://example.com/verify?token=abc"));
        assertNotEquals(-1, html.indexOf("SKP"));
    }
}
