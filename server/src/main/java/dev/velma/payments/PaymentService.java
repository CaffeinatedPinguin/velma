package dev.velma.payments;

import dev.velma.payments.domain.ScheduleRule;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * One service of a person: a subscription or a bill with its rhythm. The state (active or ended) is
 * never stored; see {@link PaymentServiceView#state}.
 *
 * @param schedule the current rhythm; its {@code effectiveFrom} is the anchor
 * @param renewedFromId the service this one renews, or {@code null}
 */
public record PaymentService(
        UUID id,
        ServiceType type,
        String title,
        @Nullable String description,
        List<UUID> tagIds,
        @Nullable UUID defaultMethodId,
        @Nullable BigDecimal defaultAmount,
        @Nullable String currency,
        SettleMode settleMode,
        boolean autoRenew,
        ScheduleRule schedule,
        @Nullable LocalDate endDate,
        @Nullable UUID renewedFromId,
        ProviderDetails provider,
        ServiceReminders reminders) {}
