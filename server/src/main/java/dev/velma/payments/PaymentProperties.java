package dev.velma.payments;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The operator settings of the payments module. Defaults live only in {@code application.yml}.
 *
 * @param maxGeneratedPeriods the largest number of periods a schedule may hold between its start and
 *     the last reached period; a typo in the anchor year would otherwise generate hundreds of thousands of rows
 * @param autoSettleBatchSize the largest number of due occurrences one automatic settling run of one person
 *     settles; the rest waits for the next run
 */
@ConfigurationProperties(prefix = "velma.payments")
public record PaymentProperties(int maxGeneratedPeriods, int autoSettleBatchSize) {

    public PaymentProperties {
        if (maxGeneratedPeriods < 1) {
            throw new IllegalArgumentException("velma.payments.max-generated-periods must be at least one.");
        }

        if (autoSettleBatchSize < 1) {
            throw new IllegalArgumentException("velma.payments.auto-settle-batch-size must be at least one.");
        }
    }
}
