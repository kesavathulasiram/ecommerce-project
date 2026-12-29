package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.AuthToken;
import ecommerce_backend.repository.AuthTokenRepository;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

/** Creates and consumes single-use tokens. The raw token is only ever sent to the user, never stored. */
@Service
public class TokenService {

    public static final String EMAIL_VERIFY = "EMAIL_VERIFY";
    public static final String PASSWORD_RESET = "PASSWORD_RESET";
    public static final String OTP_USED = "OTP_USED";

    private final AuthTokenRepository repository;
    private final MongoTemplate mongoTemplate;
    private final SecureRandom random = new SecureRandom();

    public TokenService(AuthTokenRepository repository, MongoTemplate mongoTemplate) {
        this.repository = repository;
        this.mongoTemplate = mongoTemplate;
    }

    /** Issues a new token for the user. Older tokens of the same type stop working. */
    public String issue(String userId, String type, Duration lifetime) {
        repository.deleteByExpiresAtBefore(Instant.now());
        repository.deleteByUserIdAndType(userId, type);

        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        repository.save(new AuthToken(userId, type, sha256(raw), Instant.now().plus(lifetime)));
        return raw;
    }

    /** Atomically removes the token (so it can never be used twice) and returns the owner's user id. */
    public String consume(String raw, String type) {
        if (raw == null || raw.isBlank()) {
            throw ApiException.badRequest("This link is invalid or has expired");
        }

        Query query = new Query(Criteria.where("tokenHash").is(sha256(raw.trim())).and("type").is(type));
        AuthToken token = mongoTemplate.findAndRemove(query, AuthToken.class);

        if (token == null || token.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.badRequest("This link is invalid or has expired");
        }

        return token.getUserId();
    }

    /** Remembers that a secret (for example an OTP access token) was used. Returns false if it was used before. */
    public boolean markUsedOnce(String secret, String type, Duration remember) {
        String hash = sha256(secret);

        if (repository.existsByTokenHashAndType(hash, type)) {
            return false;
        }

        repository.save(new AuthToken(null, type, hash, Instant.now().plus(remember)));
        return true;
    }

    public static String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
