package ecommerce_backend.service;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Pure unit tests: product gallery normalisation and the decision on MSG91's verify-token reply. */
class GalleryAndOtpTest {

    @Test
    void galleryIsTrimmedDeduplicatedAndCappedAtEight() {
        assertEquals(List.of("https://a/1.png", "https://a/2.png"),
                ProductService.normalizeGallery(null, List.of(" https://a/1.png ", "", "https://a/2.png", "https://a/1.png")));

        List<String> ten = java.util.stream.IntStream.range(0, 10).mapToObj(i -> "https://a/" + i + ".png").toList();
        assertEquals(8, ProductService.normalizeGallery(null, ten).size());
        assertEquals("https://a/0.png", ProductService.normalizeGallery(null, ten).get(0));
    }

    @Test
    void legacySingleImageBecomesAOneImageGallery() {
        assertEquals(List.of("https://a/1.png"), ProductService.normalizeGallery(" https://a/1.png ", null));
        assertTrue(ProductService.normalizeGallery("", null).isEmpty());
        assertTrue(ProductService.normalizeGallery(null, null).isEmpty());
        // an explicit (even empty) list wins over the single field
        assertTrue(ProductService.normalizeGallery("https://a/1.png", List.of()).isEmpty());
    }

    @Test
    void msg91ReplyIsAcceptedOnlyForTheSameNumberOnSuccess() {
        assertTrue(Msg91Service.isVerifiedFor(Map.of("type", "success", "message", "919876543210"), "9876543210"));
        assertTrue(Msg91Service.isVerifiedFor(Map.of("type", "success", "message", "9876543210"), "9876543210"));
        assertTrue(Msg91Service.isVerifiedFor(Map.of("type", "SUCCESS", "message", "+91 98765 43210"), "9876543210"));

        assertFalse(Msg91Service.isVerifiedFor(Map.of("type", "success", "message", "919999999999"), "9876543210"), "other number");
        assertFalse(Msg91Service.isVerifiedFor(Map.of("type", "error", "message", "919876543210"), "9876543210"));
        assertFalse(Msg91Service.isVerifiedFor(Map.of("type", "success", "code", "201", "message", "919876543210"), "9876543210"), "code 201 is a failure even with type success");
        assertFalse(Msg91Service.isVerifiedFor(Map.of("type", "success"), "9876543210"), "no identifier: fail closed");
        assertFalse(Msg91Service.isVerifiedFor(Map.of("type", "success", "message", "someone@example.com"), "9876543210"), "email identifier is not a phone");
        assertFalse(Msg91Service.isVerifiedFor(null, "9876543210"));
        assertFalse(Msg91Service.isVerifiedFor(Map.of("type", "success", "message", "919876543210"), null));
    }
}
