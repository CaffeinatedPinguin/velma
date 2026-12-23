package dev.velma.payments.internal;

import dev.velma.payments.PaymentMethodType;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.payments.domain.ReminderPolicy;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Plans the expiry reminder of one card under the lock of its row. A retired, single-use or expiry-less
 * card gets nothing; the reminder goes out {@code N} days before the last day of validity.
 */
@Component
@RequiredArgsConstructor
class CardReminderPlanner {

    private final PaymentMethodRepository methods;

    private final ReminderDeliveries deliveries;

    @Transactional
    int plan(UUID methodId, ReminderContext context) {
        Optional<PaymentMethodEntity> locked =
                methods.findLockedByIdAndPersonId(methodId, context.person().value());
        if (locked.isEmpty()) {
            return 0;
        }
        PaymentMethodEntity method = locked.get();
        Integer year = method.getExpiryYear();
        Integer month = method.getExpiryMonth();
        if (method.getType() != PaymentMethodType.CARD
                || method.isRetired()
                || method.isSingleUse()
                || year == null
                || month == null) {
            return 0;
        }
        var mode = method.getExpiryReminderMode();
        ReminderOverride override =
                mode == null ? ReminderOverride.INHERIT : new ReminderOverride(mode, method.getExpiryReminderDays());
        OptionalInt days = ReminderPolicy.resolveDays(context.settings().cardExpiry(), override);
        if (days.isEmpty()) {
            return 0;
        }
        LocalDate expiry = YearMonth.of(year, month).atEndOfMonth();
        return deliveries.schedule(
                context,
                ReminderPolicy.cardExpiry(method.getId(), expiry, days.getAsInt()),
                ReminderMessages.keyOf(ReminderKind.CARD_EXPIRY),
                ReminderMessages.parameters(method.getName(), null, null, expiry),
                ReminderMessages.METHODS_URL);
    }
}
