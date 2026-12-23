package dev.velma.payments.internal;

import dev.velma.payments.PaymentMethod;
import dev.velma.payments.domain.ReminderOverride;
import java.time.YearMonth;
import org.jspecify.annotations.Nullable;

/** Maps the payment method entity to the public record; the entity never leaves {@code internal}. */
final class PaymentMethodMapper {

    private PaymentMethodMapper() {}

    static PaymentMethod toPaymentMethod(
            PaymentMethodEntity entity, long defaultServiceCount, @Nullable MethodSettlementUsage usage) {
        return new PaymentMethod(
                entity.getId(),
                entity.getType(),
                entity.getName(),
                entity.isRetired(),
                entity.isSingleUse(),
                entity.getLastFour(),
                expiryOf(entity),
                entity.getBankName(),
                entity.getPaypalEmail(),
                reminderOf(entity),
                Math.toIntExact(defaultServiceCount),
                usage != null,
                usage != null && entity.isSingleUse() && entity.isRetired() ? usage.lastPaidAt() : null);
    }

    private static @Nullable YearMonth expiryOf(PaymentMethodEntity entity) {
        Integer year = entity.getExpiryYear();
        Integer month = entity.getExpiryMonth();
        if (year == null || month == null) {
            return null;
        }
        return YearMonth.of(year, month);
    }

    private static @Nullable ReminderOverride reminderOf(PaymentMethodEntity entity) {
        var mode = entity.getExpiryReminderMode();
        if (mode == null) {
            return null;
        }
        return new ReminderOverride(mode, entity.getExpiryReminderDays());
    }
}
