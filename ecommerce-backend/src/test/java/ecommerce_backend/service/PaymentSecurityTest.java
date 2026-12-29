package ecommerce_backend.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Pure unit tests (no database, no network): Razorpay signature checking and money conversion. */
class PaymentSecurityTest {

    // Expected values were produced independently with Python's hmac module (HMAC-SHA256).
    private static final String CHECKOUT_SIGNATURE = "4e29c3db4c2941c4f1b1845d71c004542e3b6439806ce9aeef5e5d9d291c48fe";
    private static final String WEBHOOK_BODY = "{\"event\":\"payment.captured\",\"payload\":{}}";
    private static final String WEBHOOK_SIGNATURE = "a76da82c6ccefc623c7ebe75bb5e0a86e18fd359c5758af0550385f1182a1b2f";

    private final RazorpayService razorpay =
            new RazorpayService("rzp_test_dummy", "test_key_secret", "test_webhook_secret", "https://api.razorpay.com/v1");

    @Test
    void validCheckoutSignatureIsAccepted() {
        assertTrue(razorpay.verifyPaymentSignature("order_TEST123", "pay_TEST456", CHECKOUT_SIGNATURE));
    }

    @Test
    void tamperedCheckoutSignatureIsRejected() {
        assertFalse(razorpay.verifyPaymentSignature("order_TEST123", "pay_OTHER", CHECKOUT_SIGNATURE));
        assertFalse(razorpay.verifyPaymentSignature("order_TEST123", "pay_TEST456", CHECKOUT_SIGNATURE.replace('4', '5')));
        assertFalse(razorpay.verifyPaymentSignature("order_TEST123", "pay_TEST456", ""));
        assertFalse(razorpay.verifyPaymentSignature(null, "pay_TEST456", CHECKOUT_SIGNATURE));
    }

    @Test
    void webhookSignatureIsCheckedAgainstTheRawBody() {
        assertTrue(razorpay.verifyWebhookSignature(WEBHOOK_BODY, WEBHOOK_SIGNATURE));
        assertFalse(razorpay.verifyWebhookSignature(WEBHOOK_BODY + " ", WEBHOOK_SIGNATURE));
        assertFalse(razorpay.verifyWebhookSignature(WEBHOOK_BODY, null));
    }

    @Test
    void withoutSecretsNothingVerifies() {
        RazorpayService unconfigured = new RazorpayService("", "", "", "https://api.razorpay.com/v1");
        assertFalse(unconfigured.isConfigured());
        assertFalse(unconfigured.verifyPaymentSignature("order_TEST123", "pay_TEST456", CHECKOUT_SIGNATURE));
        assertFalse(unconfigured.verifyWebhookSignature(WEBHOOK_BODY, WEBHOOK_SIGNATURE));
    }

    @Test
    void modeComesFromTheKeyPrefix() {
        assertEquals("test", razorpay.mode());
        assertEquals("live", new RazorpayService("rzp_live_x", "s", "w", "https://api.razorpay.com/v1").mode());
    }

    @Test
    void rupeesAreConvertedToPaiseWithoutRoundingErrors() {
        assertEquals(49900L, PaymentService.toPaise(499.0));
        assertEquals(1999L, PaymentService.toPaise(19.99));
        assertEquals(10L, PaymentService.toPaise(0.1));
        assertEquals(29L, PaymentService.toPaise(0.29));
    }
}
