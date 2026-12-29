package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.ImageAsset;
import org.junit.jupiter.api.Test;

import java.util.Base64;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Pure unit tests (no network, no Cloudinary account): signing, file validation and uploaded-image bookkeeping. */
class ImageUploadTest {

    private static final byte[] PNG = Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==");

    // ---- signature: both vectors are the examples printed in Cloudinary's "Generating authentication signatures" page
    @Test
    void signatureMatchesCloudinarysDocumentedExamples() {
        assertEquals("a21ad0f63beb4de2e5575204b79ab90bffb02c10",
                CloudinaryService.sign(Map.of("timestamp", "1315060510"), "abcd"));
        assertEquals("bfd09f95f331f558cbd1320e67aa8d488770583e",
                CloudinaryService.sign(Map.of(
                        "timestamp", "1315060510",
                        "public_id", "sample_image",
                        "eager", "w_400,h_300,c_pad|w_260,h_200,c_crop"), "abcd"));
    }

    @Test
    void signatureIgnoresEmptyValuesAndDependsOnTheSecret() {
        assertEquals(CloudinaryService.sign(Map.of("timestamp", "1"), "s"),
                CloudinaryService.sign(Map.of("timestamp", "1", "folder", ""), "s"));
        assertFalse(CloudinaryService.sign(Map.of("timestamp", "1"), "s1").equals(CloudinaryService.sign(Map.of("timestamp", "1"), "s2")));
    }

    // ---- file validation looks at the real bytes
    @Test
    void realImagesAreRecognisedByTheirBytes() {
        assertEquals("image/png", ImageValidator.detectType(PNG));
        byte[] jpeg = new byte[20];
        jpeg[0] = (byte) 0xFF; jpeg[1] = (byte) 0xD8; jpeg[2] = (byte) 0xFF;
        assertEquals("image/jpeg", ImageValidator.detectType(jpeg));
        byte[] webp = new byte[20];
        System.arraycopy("RIFF".getBytes(), 0, webp, 0, 4);
        System.arraycopy("WEBP".getBytes(), 0, webp, 8, 4);
        assertEquals("image/webp", ImageValidator.detectType(webp));
        assertEquals("png", ImageValidator.extensionFor("image/png"));
    }

    @Test
    void nonImagesAndOversizedFilesAreRejectedWithClearMessages() {
        assertNull(ImageValidator.detectType("<html>hello world</html>".getBytes()));
        assertNull(ImageValidator.detectType("GIF89a......".getBytes()), "GIF is not accepted");
        assertNull(ImageValidator.detectType(new byte[3]));
        assertNull(ImageValidator.detectType(null));

        assertEquals("image/png", ImageValidator.validate(PNG, 5 * 1024 * 1024));
        ApiException notImage = assertThrows(ApiException.class, () -> ImageValidator.validate("<svg onload=alert(1)></svg>".getBytes(), 1000));
        assertTrue(notImage.getMessage().contains("JPG, PNG or WebP"));
        ApiException tooBig = assertThrows(ApiException.class, () -> ImageValidator.validate(PNG, 10));
        assertTrue(tooBig.getMessage().contains("too large"));
        assertThrows(ApiException.class, () -> ImageValidator.validate(new byte[0], 1000));
    }

    // ---- which assets belong to this shop
    @Test
    void onlyAssetsInOurAccountAndFolderAreTrusted() {
        String folder = "skp-shopping/products";
        ImageAsset ok = new ImageAsset("https://res.cloudinary.com/mycloud/image/upload/v1/skp-shopping/products/abc.jpg", "skp-shopping/products/abc");
        assertTrue(CloudinaryService.isOurAsset(ok, "mycloud", folder));
        assertFalse(CloudinaryService.isOurAsset(ok, "othercloud", folder), "different account");
        assertFalse(CloudinaryService.isOurAsset(new ImageAsset(ok.url(), "other-folder/abc"), "mycloud", folder), "outside our folder");
        assertFalse(CloudinaryService.isOurAsset(new ImageAsset(ok.url(), "skp-shopping/products/../abc"), "mycloud", folder), "path trick");
        assertFalse(CloudinaryService.isOurAsset(new ImageAsset("https://evil.example.com/skp-shopping/products/abc.jpg", "skp-shopping/products/abc"), "mycloud", folder));
        assertFalse(CloudinaryService.isOurAsset(new ImageAsset("http://res.cloudinary.com/mycloud/skp-shopping/products/abc", "skp-shopping/products/abc"), "mycloud", folder), "not https");
        assertFalse(CloudinaryService.isOurAsset(null, "mycloud", folder));
        assertFalse(CloudinaryService.isOurAsset(ok, "", folder), "not configured");
    }

    // ---- delete / replace bookkeeping when a product is saved
    @Test
    void savingKeepsShownUploadsInGalleryOrderAndReportsDroppedOnesForDeletion() {
        ImageAsset a = new ImageAsset("https://c/a.jpg", "f/a");
        ImageAsset b = new ImageAsset("https://c/b.jpg", "f/b");
        ImageAsset c = new ImageAsset("https://c/c.jpg", "f/c");

        // b is removed from the gallery (deleted), c is a new upload (replacement), main image becomes c
        List<String> gallery = List.of("https://c/c.jpg", "https://c/a.jpg", "https://manual.example.com/legacy.png");
        List<ImageAsset> kept = ProductService.keepAssets(gallery, List.of(c), List.of(a, b), x -> true);
        assertEquals(List.of(c, a), kept);
        assertEquals(List.of(b), ProductService.removedAssets(List.of(a, b), kept));
    }

    @Test
    void untrustedClaimsAreDroppedAndExistingAssetsSurviveClientsThatSendNoClaims() {
        ImageAsset a = new ImageAsset("https://c/a.jpg", "f/a");
        ImageAsset stranger = new ImageAsset("https://c/s.jpg", "f/s");
        List<String> gallery = List.of("https://c/a.jpg", "https://c/s.jpg");
        List<ImageAsset> kept = ProductService.keepAssets(gallery, List.of(stranger), List.of(a), x -> false);
        assertEquals(List.of(a), kept, "the stranger's URL stays a plain image but is never tracked, so it is never deleted");
        assertTrue(ProductService.removedAssets(List.of(a), kept).isEmpty());
        // clearing the gallery removes everything that was uploaded
        assertEquals(List.of(a), ProductService.removedAssets(List.of(a), ProductService.keepAssets(List.of(), null, List.of(a), x -> true)));
    }
}
