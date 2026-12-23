package dev.velma.security;

import java.time.Duration;
import java.util.Objects;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Operator settings of the per-token request limit; defaults live in application.yml. */
@ConfigurationProperties(prefix = "velma.security.token-rate-limit")
public record TokenRateLimitProperties(int limit, Duration window) {

    public TokenRateLimitProperties {
        if (limit < 1) {
            throw new IllegalArgumentException("velma.security.token-rate-limit.limit must be at least one.");
        }

        Objects.requireNonNull(window, "velma.security.token-rate-limit.window");
        if (window.isNegative() || window.isZero()) {
            throw new IllegalArgumentException("velma.security.token-rate-limit.window must be positive.");
        }
    }
}
