package dev.velma.payments.internal;

import dev.velma.payments.PaymentMethodType;
import dev.velma.payments.domain.PlannedReminder;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ReminderMode;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.payments.domain.ReminderPolicy;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Objects;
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
        UUID person = context.person().value();
        Optional<PaymentMethodEntity> locked = methods.findLockedByIdAndPersonId(methodId, person);

        return locked.isPresent() && hasExpiryReminder(locked.get()) ? planCard(locked.get(), context) : 0;
    }

    private static boolean hasExpiryReminder(PaymentMethodEntity method) {
        boolean card = method.getType() == PaymentMethodType.CARD;
        boolean usable = !method.isRetired() && !method.isSingleUse();

        return card && usable && method.getExpiryYear() != null && method.getExpiryMonth() != null;
    }

    private int planCard(PaymentMethodEntity method, ReminderContext context) {
        ReminderOverride override = overrideOf(method);
        var setting = context.settings().cardExpiry();
        OptionalInt days = ReminderPolicy.resolveDays(setting, override);
        int planned = 0;
        if (days.isPresent()) {
            int year = Objects.requireNonNull(method.getExpiryYear());
            int month = Objects.requireNonNull(method.getExpiryMonth());
            LocalDate expiry = YearMonth.of(year, month).atEndOfMonth();
            PlannedReminder reminder = ReminderPolicy.cardExpiry(method.getId(), expiry, days.getAsInt());
            var text = new ReminderText(
                    ReminderKind.CARD_EXPIRY, method.getName(), null, null, expiry, ReminderMessages.METHODS_URL);

            planned = deliveries.schedule(context, reminder, text);
        }

        return planned;
    }

    private static ReminderOverride overrideOf(PaymentMethodEntity method) {
        ReminderMode mode = method.getExpiryReminderMode();
        return mode == null ? ReminderOverride.INHERIT : new ReminderOverride(mode, method.getExpiryReminderDays());
    }
}
