package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;

/**
 * Validates an uploaded image by looking at its real bytes, not at the file name or the Content-Type header
 * (both are chosen by the client). Only JPEG, PNG and WebP are accepted.
 */
public final class ImageValidator {

    private ImageValidator() {
    }

    /** Returns the real type ("image/jpeg", "image/png", "image/webp") or null when it is not an accepted image. */
    public static String detectType(byte[] b) {
        if (b == null || b.length < 12) {
            return null;
        }
        if ((b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if ((b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G'
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return "image/png";
        }
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "image/webp";
        }
        return null;
    }

    public static String extensionFor(String type) {
        return switch (type) {
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            default -> "jpg";
        };
    }

    /** Throws a 400 with a clear message, otherwise returns the detected type. */
    public static String validate(byte[] bytes, long maxBytes) {
        if (bytes == null || bytes.length == 0) {
            throw ApiException.badRequest("The file is empty");
        }
        if (bytes.length > maxBytes) {
            throw ApiException.badRequest("The image is too large. The limit is " + (maxBytes / (1024 * 1024)) + " MB");
        }
        String type = detectType(bytes);
        if (type == null) {
            throw ApiException.badRequest("Only JPG, PNG or WebP images are allowed");
        }
        return type;
    }
}
