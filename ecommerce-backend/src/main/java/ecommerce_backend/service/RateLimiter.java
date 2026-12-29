package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

/** Small in-memory sliding-window limiter for sensitive endpoints (resets when the server restarts). */
@Service
public class RateLimiter {

    private final ConcurrentHashMap<String, Deque<Long>> hits = new ConcurrentHashMap<>();

    /** Throws 429 when {@code key} was used more than {@code max} times within {@code window}. */
    public void check(String key, int max, Duration window) {
        long now = System.currentTimeMillis();
        long cutoff = now - window.toMillis();

        Deque<Long> deque = hits.computeIfAbsent(key, k -> new ArrayDeque<>());

        synchronized (deque) {
            while (!deque.isEmpty() && deque.peekFirst() < cutoff) {
                deque.pollFirst();
            }

            if (deque.size() >= max) {
                throw ApiException.tooMany("Too many requests. Please wait a while and try again.");
            }

            deque.addLast(now);
        }

        if (hits.size() > 20000) {
            hits.entrySet().removeIf(entry -> {
                synchronized (entry.getValue()) {
                    return entry.getValue().isEmpty() || entry.getValue().peekLast() < cutoff;
                }
            });
        }
    }
}
