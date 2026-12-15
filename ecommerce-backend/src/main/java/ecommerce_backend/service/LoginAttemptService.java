package ecommerce_backend.service;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Simple brute-force protection: after 5 failed logins for an email, further attempts for that
 * email are rejected for 15 minutes. Kept in memory (resets on restart, which is fine for a single instance).
 */
@Service
public class LoginAttemptService {

    private static final int MAX_FAILURES = 5;
    private static final Duration LOCK_TIME = Duration.ofMinutes(15);

    private record Attempt(int failures, Instant firstFailure) {
    }

    private final ConcurrentHashMap<String, Attempt> attempts = new ConcurrentHashMap<>();

    public boolean isBlocked(String key) {
        Attempt attempt = attempts.get(key);

        if (attempt == null) {
            return false;
        }

        if (attempt.firstFailure().plus(LOCK_TIME).isBefore(Instant.now())) {
            attempts.remove(key);
            return false;
        }

        return attempt.failures() >= MAX_FAILURES;
    }

    public void recordFailure(String key) {
        Instant now = Instant.now();

        attempts.compute(key, (k, current) -> {
            if (current == null || current.firstFailure().plus(LOCK_TIME).isBefore(now)) {
                return new Attempt(1, now);
            }
            return new Attempt(current.failures() + 1, current.firstFailure());
        });
    }

    public void reset(String key) {
        attempts.remove(key);
    }
}
