package dev.velma.payments.internal;

import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.PlannedReminder;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.payments.domain.ReminderPolicy;
import java.time.LocalDate;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Plans the reminders of one one-off payment under the lock of its row; it follows the setting of the person. */
@Component
@RequiredArgsConstructor
class OneOffReminderPlanner {

    private final PaymentOccurrenceRepository occurrences;

    private final ReminderDeliveries deliveries;

    @Transactional
    int plan(UUID occurrenceId, ReminderContext context) {
        UUID person = context.person().value();
        Optional<PaymentOccurrenceEntity> locked = occurrences.findLockedByIdAndPersonId(occurrenceId, person);

        return locked.filter(row -> row.getServiceId() == null)
                .map(row -> planOpen(row, context))
                .orElse(0);
    }

    private int planOpen(PaymentOccurrenceEntity occurrence, ReminderContext context) {
        int planned = OccurrenceReminders.snooze(occurrence, null, deliveries, context);
        LocalDate due = occurrence.getDueDate();
        var setting = context.settings().dueSoon();
        OptionalInt days = ReminderPolicy.resolveDays(setting, ReminderOverride.INHERIT);
        if (occurrence.getStatus() == PaymentStatus.EXPECTED && due != null && days.isPresent()) {
            PlannedReminder reminder = ReminderPolicy.dueSoonOffSchedule(occurrence.getId(), due, days.getAsInt());
            ReminderText text = OccurrenceReminders.textOf(occurrence, null, ReminderKind.DUE_SOON);
            planned += deliveries.schedule(context, reminder, text);
        }

        return planned;
    }
}
