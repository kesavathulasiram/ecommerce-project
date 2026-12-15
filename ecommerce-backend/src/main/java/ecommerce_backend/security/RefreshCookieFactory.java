package ecommerce_backend.security;

import ecommerce_backend.service.RefreshTokenService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

/** Builds the refresh-token cookie: HttpOnly (no JavaScript access), Secure in production, path-limited. */
@Component
public class RefreshCookieFactory {

    public static final String NAME = "refresh_token";
    private static final String PATH = "/api/auth";

    private final RefreshTokenService refreshTokenService;
    private final boolean secure;

    public RefreshCookieFactory(RefreshTokenService refreshTokenService,
                                @Value("${app.cookie.secure}") boolean secure) {
        this.refreshTokenService = refreshTokenService;
        this.secure = secure;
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
                .sameSite("Lax")
                .path(PATH)
                .maxAge(maxAge)
                .build();
    }
}
