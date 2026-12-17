package dev.velma.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** An in-memory fixed-window limiter keyed by a non-secret token fingerprint or client bucket. */
@Component
@RequiredArgsConstructor
final class WindowRateLimiter implements RateLimiter {

    private final Clock clock;

    private final TokenRateLimitProperties properties;

    private final Map<String, Window> windows = new HashMap<>();

    @Override
    public Optional<Duration> tryAcquire(String key) {
        Instant now = clock.instant();
        synchronized (windows) {
            purgeExpired(now);
            Window window = windows.get(key);
            Optional<Duration> result;
            if (window == null) {
                Instant resetAt = now.plus(properties.window());
                Window created = new Window(resetAt, 1);
                windows.put(key, created);
                result = Optional.empty();
            } else if (window.count < properties.limit()) {
                window.count++;
                result = Optional.empty();
            } else {
                Duration wait = Duration.between(now, window.resetAt);
                result = Optional.of(wait);
            }
            return result;
        }
    }

    @Override
    public Optional<Duration> waitIfLimited(String key) {
        Instant now = clock.instant();
        synchronized (windows) {
            purgeExpired(now);
            Window window = windows.get(key);
            Optional<Duration> result = Optional.empty();
            if (window != null && window.count >= properties.limit()) {
                Duration wait = Duration.between(now, window.resetAt);
                result = Optional.of(wait);
            }
            return result;
        }
    }

    private void purgeExpired(Instant now) {
        windows.entrySet().removeIf(entry -> !now.isBefore(entry.getValue().resetAt));
    }

    private static final class Window {

        private final Instant resetAt;

        private int count;

        private Window(Instant resetAt, int count) {
            this.resetAt = resetAt;
            this.count = count;
        }
    }
}
