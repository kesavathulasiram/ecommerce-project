package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.RefreshToken;
import ecommerce_backend.repository.RefreshTokenRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class RefreshTokenService {

    private final RefreshTokenRepository repository;
    private final Duration lifetime;
    private final SecureRandom random = new SecureRandom();

    public RefreshTokenService(RefreshTokenRepository repository,
                               @Value("${app.refresh.days}") long days) {
        this.repository = repository;
        this.lifetime = Duration.ofDays(days);
    }

    public Duration getLifetime() {
        return lifetime;
    }

    /** Creates a new random token, stores its hash and returns the raw value (sent once, as an HttpOnly cookie). */
    public String issue(String userId) {
        repository.deleteByExpiresAtBefore(Instant.now());

        byte[] bytes = new byte[48];
        random.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        repository.save(new RefreshToken(hash(raw), userId, Instant.now().plus(lifetime)));

        return raw;
    }

    /** One-time use: the token is deleted when consumed (rotation). Returns the owner's user id. */
    public String consume(String raw) {
        if (raw == null || raw.isBlank()) {
            throw ApiException.unauthorized("Session expired. Please log in again.");
        }

        RefreshToken stored = repository.findByTokenHash(hash(raw));

        if (stored == null) {
            throw ApiException.unauthorized("Session expired. Please log in again.");
        }

        repository.delete(stored);

        if (stored.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.unauthorized("Session expired. Please log in again.");
        }

        return stored.getUserId();
    }

    public void revoke(String raw) {
        if (raw == null || raw.isBlank()) {
            return;
        }
        RefreshToken stored = repository.findByTokenHash(hash(raw));
        if (stored != null) {
            repository.delete(stored);
        }
    }

    public void revokeAll(String userId) {
        repository.deleteByUserId(userId);
    }

    private static String hash(String raw) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
