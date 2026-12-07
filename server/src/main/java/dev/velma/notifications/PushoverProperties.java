package dev.velma.notifications;

import java.net.URI;
import java.time.Duration;
import java.util.Objects;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The fixed Pushover endpoint and the HTTP timeouts. The person cannot change the address; only the
 * operator can override the default through the environment (ADR 0013).
 */
@ConfigurationProperties(prefix = "velma.notifications.pushover")
public record PushoverProperties(URI apiUrl, Duration connectTimeout, Duration readTimeout) {

    public PushoverProperties {
        Objects.requireNonNull(apiUrl, "velma.notifications.pushover.api-url");
        String scheme = apiUrl.getScheme();
        boolean http = "http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme);
        if (!http || apiUrl.getHost() == null) {
            throw new IllegalArgumentException(
                    "velma.notifications.pushover.api-url must be an http or https URL with a host.");
        }
        requirePositive(connectTimeout, "velma.notifications.pushover.connect-timeout");
        requirePositive(readTimeout, "velma.notifications.pushover.read-timeout");
    }

    private static void requirePositive(Duration duration, String name) {
        Objects.requireNonNull(duration, name);
        if (duration.isNegative() || duration.isZero()) {
            throw new IllegalArgumentException(name + " must be positive.");
        }
    }
}
