package dev.velma.payments;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The operator settings of the payments module. Defaults live only in {@code application.yml}.
 *
 * @param maxGeneratedPeriods the largest number of periods a schedule may hold between its start and
 *     the last reached period; a typo in the anchor year would otherwise generate hundreds of thousands of rows
 */
@ConfigurationProperties(prefix = "velma.payments")
public record PaymentProperties(int maxGeneratedPeriods) {

    public PaymentProperties {
        if (maxGeneratedPeriods < 1) {
            throw new IllegalArgumentException("velma.payments.max-generated-periods must be at least one.");
        }
    }
}
