package ecommerce_backend.security;

import ecommerce_backend.service.RefreshTokenService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Builds the refresh-token cookie: HttpOnly (no JavaScript access), Secure in production, path-limited.
 *
 * SameSite is configurable (COOKIE_SAMESITE):
 *  - Lax  (default) works when the website and the API share a site, and for local development
 *    (http://localhost:5173 -> http://localhost:8080).
 *  - None is needed when the website and the API are on different sites, for example two separate
 *    *.onrender.com services. Browsers only accept SameSite=None together with Secure (HTTPS).
 */
@Component
public class RefreshCookieFactory {

    public static final String NAME = "refresh_token";
    private static final String PATH = "/api/auth";

    private final RefreshTokenService refreshTokenService;
    private final boolean secure;
    private final String sameSite;

    public RefreshCookieFactory(RefreshTokenService refreshTokenService,
                                @Value("${app.cookie.secure}") boolean secure,
                                @Value("${app.cookie.same-site:Lax}") String sameSite) {
        this.refreshTokenService = refreshTokenService;
        this.secure = secure;
        this.sameSite = normalizeSameSite(sameSite);

        if ("None".equals(this.sameSite) && !secure) {
            throw new IllegalStateException(
                    "COOKIE_SAMESITE=None requires COOKIE_SECURE=true (browsers reject SameSite=None cookies without Secure).");
        }
    }

    public ResponseCookie create(String rawToken) {
        return build(rawToken, refreshTokenService.getLifetime());
    }

    public ResponseCookie clear() {
        return build("", Duration.ZERO);
    }

    private ResponseCookie build(String value, Duration maxAge) {
        return ResponseCookie.from(NAME, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite(sameSite)
                .path(PATH)
                .maxAge(maxAge)
                .build();
    }

    private static String normalizeSameSite(String value) {
        String text = value == null ? "" : value.trim();

        if (text.isEmpty() || "lax".equalsIgnoreCase(text)) {
            return "Lax";
        }
        if ("strict".equalsIgnoreCase(text)) {
            return "Strict";
        }
        if ("none".equalsIgnoreCase(text)) {
            return "None";
        }

        throw new IllegalStateException("COOKIE_SAMESITE must be Lax, Strict or None but was: " + text);
    }
}
