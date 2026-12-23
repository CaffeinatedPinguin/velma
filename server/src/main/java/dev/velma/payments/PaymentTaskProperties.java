package dev.velma.payments;

import java.time.Duration;
import java.util.Objects;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The operator settings of the background task of payments: how often it runs (also once at start), how
 * many people one page holds and how many rounds of automatic settling one person gets per run.
 *
 * @param period the wait between two runs
 * @param batchSize the number of people read per page
 * @param maxSettleRounds the most automatic settling rounds per person and run; each round settles up to
 *     {@code velma.payments.auto-settle-batch-size} rows
 */
@ConfigurationProperties(prefix = "velma.payments.task")
public record PaymentTaskProperties(Duration period, int batchSize, int maxSettleRounds) {

    public PaymentTaskProperties {
        Objects.requireNonNull(period, "velma.payments.task.period");
        if (period.isNegative() || period.isZero()) {
            throw new IllegalArgumentException("velma.payments.task.period must be positive.");
        }

        if (batchSize < 1) {
            throw new IllegalArgumentException("velma.payments.task.batch-size must be at least one.");
        }

        if (maxSettleRounds < 1) {
            throw new IllegalArgumentException("velma.payments.task.max-settle-rounds must be at least one.");
        }
    }
}
