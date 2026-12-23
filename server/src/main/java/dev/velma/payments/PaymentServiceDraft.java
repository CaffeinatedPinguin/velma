package dev.velma.payments;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The input of a service create, renewal or update: everything but the rhythm, which only a create,
 * a renewal and a schedule change set. The constructor is the single place the text fields become
 * their stored form; the service checks the lengths and the rules of the combination.
 *
 * @param tagIds the person's tags; duplicates are dropped, the order is kept
 * @param defaultAmount the amount of one period, at least 0 with two decimals, or {@code null} for unknown
 * @param autoRenew whether the provider renews the service by itself (information only)
 * @param endDate the last day periods are generated for, or {@code null}
 */
public record PaymentServiceDraft(
        ServiceType type,
        String title,
        @Nullable String description,
        List<UUID> tagIds,
        @Nullable UUID defaultMethodId,
        @Nullable BigDecimal defaultAmount,
        @Nullable String currency,
        SettleMode settleMode,
        boolean autoRenew,
        @Nullable LocalDate endDate,
        ProviderDetails provider,
        ServiceReminders reminders) {

    public PaymentServiceDraft {
        title = title.strip();
        description = description == null || description.isBlank() ? null : description.strip();
        tagIds = tagIds.stream().distinct().toList();
        defaultAmount = defaultAmount == null
                ? null
                : defaultAmount.setScale(PaymentLimits.AMOUNT_FRACTION_DIGITS, RoundingMode.UNNECESSARY);
    }
}
