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
public record PushoverProperties(URI apiUrl, Duration connectTimeout, Duration readTimeout, boolean allowPlainHttp) {

    public PushoverProperties {
        Objects.requireNonNull(apiUrl, "velma.notifications.pushover.api-url");
        String scheme = apiUrl.getScheme();
        String host = apiUrl.getHost();
        boolean secure = "https".equalsIgnoreCase(scheme);
        boolean testEndpoint = allowPlainHttp && host != null && "http".equalsIgnoreCase(scheme) && isLoopback(host);
        if (host == null || !(secure || testEndpoint)) {
            throw new IllegalArgumentException(
                    "velma.notifications.pushover.api-url must be https unless allow-plain-http is true.");
        }

        requirePositive(connectTimeout, "velma.notifications.pushover.connect-timeout");
        requirePositive(readTimeout, "velma.notifications.pushover.read-timeout");
    }

    /** Plain HTTP is accepted only for a local test server, never for the provider. */
    private static boolean isLoopback(String host) {
        return "localhost".equalsIgnoreCase(host)
                || "127.0.0.1".equals(host)
                || "::1".equals(host)
                || "[::1]".equals(host);
    }

    private static void requirePositive(Duration duration, String name) {
        Objects.requireNonNull(duration, name);
        if (duration.isNegative() || duration.isZero()) {
            throw new IllegalArgumentException(name + " must be positive.");
        }
    }
}
