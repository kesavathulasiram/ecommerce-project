package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;

/**
 * Verifies a Google Sign-In ID token on the server. The browser only passes the token along; it is never trusted.
 * The signature is checked against Google's published keys (JWKS). The issuer, audience, expiry and the
 * email_verified claim are checked too, so an unverified or someone else's token is rejected.
 */
@Service
public class GoogleTokenVerifier {

    private static final Logger log = LoggerFactory.getLogger(GoogleTokenVerifier.class);
    static final String JWKS_URI = "https://www.googleapis.com/oauth2/v3/certs";
    private static final String UNAUTHORIZED = "Google sign-in could not be verified. Please try again.";

    /** The verified facts we need from a Google account. */
    public record Identity(String subject, String email, String name) {
    }

    private final String clientId;
    private final NimbusJwtDecoder decoder;

    public GoogleTokenVerifier(@Value("${app.google.client-id:}") String clientId) {
        this.clientId = clientId == null ? "" : clientId.trim();
        final String expectedAudience = this.clientId;

        OAuth2TokenValidator<Jwt> issuer = jwt -> {
            String iss = jwt.getClaimAsString("iss");
            return "https://accounts.google.com".equals(iss) || "accounts.google.com".equals(iss)
                    ? OAuth2TokenValidatorResult.success()
                    : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_issuer", "Wrong token issuer", null));
        };

        OAuth2TokenValidator<Jwt> audience = jwt -> {
            List<String> aud = jwt.getAudience();
            return aud != null && !expectedAudience.isEmpty() && aud.contains(expectedAudience)
                    ? OAuth2TokenValidatorResult.success()
                    : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_audience", "Token was issued for another app", null));
        };

        OAuth2TokenValidator<Jwt> emailVerified = jwt -> Boolean.TRUE.equals(jwt.getClaimAsBoolean("email_verified"))
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("unverified_email", "Google email is not verified", null));

        this.decoder = NimbusJwtDecoder.withJwkSetUri(JWKS_URI).build();
        this.decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                new JwtTimestampValidator(), issuer, audience, emailVerified));
    }

    public boolean isConfigured() {
        return !clientId.isEmpty();
    }

    /** Returns the verified Google identity, or throws ApiException (401 for any invalid token). */
    public Identity verify(String credential) {
        if (!isConfigured()) {
            throw ApiException.unavailable("Google sign-in is not configured on the server yet");
        }
        if (credential == null || credential.isBlank()) {
            throw ApiException.badRequest("Google sign-in token is missing");
        }

        Jwt jwt;
        try {
            jwt = decoder.decode(credential.trim());
        } catch (JwtException | IllegalArgumentException e) {
            log.warn("Google ID token rejected: {}", e.getClass().getSimpleName());
            throw ApiException.unauthorized(UNAUTHORIZED);
        }

        String subject = jwt.getSubject();
        String email = jwt.getClaimAsString("email");

        if (subject == null || subject.isBlank() || email == null || email.isBlank()) {
            throw ApiException.unauthorized(UNAUTHORIZED);
        }

        return new Identity(subject, email.trim().toLowerCase(Locale.ROOT), jwt.getClaimAsString("name"));
    }
}
