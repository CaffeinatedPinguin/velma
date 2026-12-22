package dev.velma.payments.domain;

import java.math.BigDecimal;

/**
 * An active service with a rhythm and a known default amount.
 *
 * @param amount the default amount of one period
 * @param currency the ISO 4217 code of the amount
 * @param unit the unit of the rhythm
 * @param interval the interval of the rhythm, at least 1
 */
public record RunRateItem(BigDecimal amount, String currency, ScheduleUnit unit, int interval) {

    public RunRateItem {
        if (interval < 1) {
            throw new IllegalArgumentException("interval must be at least 1");
        }
    }
}
