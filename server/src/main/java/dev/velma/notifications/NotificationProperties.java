package dev.velma.notifications;

import java.time.Duration;
import java.util.List;
import java.util.Objects;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Operator settings of the delivery and retention tasks. Defaults live only in {@code application.yml};
 * the constructor rejects settings that would stop the queue from making progress.
 */
@ConfigurationProperties(prefix = "velma.notifications")
public record NotificationProperties(
        Duration deliveryPeriod,
        Duration runBudget,
        Duration retentionPeriod,
        Duration lease,
        Duration retention,
        int batchSize,
        List<Duration> retryDelays) {

    public NotificationProperties {
        requirePositive(deliveryPeriod, "velma.notifications.delivery-period");
        requirePositive(runBudget, "velma.notifications.run-budget");
        if (runBudget.compareTo(deliveryPeriod) >= 0) {
            throw new IllegalArgumentException(
                    "velma.notifications.run-budget must be below velma.notifications.delivery-period.");
        }

        requirePositive(retentionPeriod, "velma.notifications.retention-period");
        requirePositive(lease, "velma.notifications.lease");
        requirePositive(retention, "velma.notifications.retention");
        if (batchSize < 1) {
            throw new IllegalArgumentException("velma.notifications.batch-size must be at least one.");
        }

        retryDelays = List.copyOf(Objects.requireNonNull(retryDelays, "velma.notifications.retry-delays"));
        if (retryDelays.isEmpty()) {
            throw new IllegalArgumentException("velma.notifications.retry-delays must not be empty.");
        }

        for (Duration delay : retryDelays) {
            requirePositive(delay, "velma.notifications.retry-delays");
        }
    }

    /**
     * The delay before the next attempt after the given number of failed attempts. A failure beyond
     * the configured list reuses the last delay; such an attempt is already {@code FAILED}.
     */
    public Duration retryDelay(int failedAttempts) {
        if (failedAttempts < 1) {
            throw new IllegalArgumentException("A failed attempt count starts at one.");
        }

        int index = Math.min(failedAttempts, retryDelays.size());
        return retryDelays.get(index - 1);
    }

    /** Whether the given failed attempt count exhausts the configured retries. */
    public boolean isExhausted(int failedAttempts) {
        return failedAttempts > retryDelays.size();
    }

    private static void requirePositive(Duration duration, String name) {
        Objects.requireNonNull(duration, name);
        if (duration.isNegative() || duration.isZero()) {
            throw new IllegalArgumentException(name + " must be positive.");
        }
    }
}
