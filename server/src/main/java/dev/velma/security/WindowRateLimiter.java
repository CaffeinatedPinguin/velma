package dev.velma.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/** An in-memory fixed-window limiter keyed by a non-secret token fingerprint or client bucket. */
@Component
@RequiredArgsConstructor
final class WindowRateLimiter implements RateLimiter {

    /** The number of entries cleanup may inspect per call, keeping every request's work bounded. */
    private static final int CLEANUP_BUDGET = 8;

    private final Clock clock;

    private final TokenRateLimitProperties properties;

    private final Map<String, Window> windows = new LinkedHashMap<>();

    @Override
    public Optional<Duration> tryAcquire(String key) {
        Instant now = clock.instant();
        synchronized (windows) {
            cleanupExpired(now);
            Window window = liveWindow(key, now);
            Optional<Duration> result;
            if (window == null) {
                Instant resetAt = now.plus(properties.window());
                windows.put(key, new Window(resetAt, 1));
                result = Optional.empty();
            } else if (window.count < properties.limit()) {
                window.count++;
                result = Optional.empty();
            } else {
                result = Optional.of(Duration.between(now, window.resetAt));
            }

            return result;
        }
    }

    @Override
    public Optional<Duration> waitIfLimited(String key) {
        Instant now = clock.instant();
        synchronized (windows) {
            cleanupExpired(now);
            Window window = liveWindow(key, now);
            Optional<Duration> result = Optional.empty();
            if (window != null && window.count >= properties.limit()) {
                result = Optional.of(Duration.between(now, window.resetAt));
            }

            return result;
        }
    }

    private @Nullable Window liveWindow(String key, Instant now) {
        Window window = windows.get(key);
        if (window != null && !now.isBefore(window.resetAt)) {
            windows.remove(key);
            window = null;
        }

        return window;
    }

    private void cleanupExpired(Instant now) {
        Iterator<Map.Entry<String, Window>> entries = windows.entrySet().iterator();
        int inspected = 0;
        while (entries.hasNext() && inspected < CLEANUP_BUDGET) {
            Map.Entry<String, Window> entry = entries.next();
            inspected++;
            if (!now.isBefore(entry.getValue().resetAt)) {
                entries.remove();
            }
        }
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
