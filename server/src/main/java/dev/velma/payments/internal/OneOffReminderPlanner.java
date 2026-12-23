package dev.velma.payments.internal;

import dev.velma.payments.domain.PaymentStatus;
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
        Optional<PaymentOccurrenceEntity> locked = occurrences.findLockedByIdAndPersonId(
                occurrenceId, context.person().value());
        if (locked.isEmpty() || locked.get().getServiceId() != null) {
            return 0;
        }
        PaymentOccurrenceEntity occurrence = locked.get();
        int planned = OccurrenceReminders.snooze(occurrence, null, deliveries, context);
        LocalDate due = occurrence.getDueDate();
        OptionalInt days = ReminderPolicy.resolveDays(context.settings().dueSoon(), ReminderOverride.INHERIT);
        if (occurrence.getStatus() == PaymentStatus.EXPECTED && due != null && days.isPresent()) {
            planned += deliveries.schedule(
                    context,
                    ReminderPolicy.dueSoonOffSchedule(occurrence.getId(), due, days.getAsInt()),
                    ReminderMessages.keyOf(ReminderKind.DUE_SOON),
                    ReminderMessages.parameters(
                            OccurrenceReminders.titleOf(occurrence, null),
                            occurrence.getAmount(),
                            occurrence.getCurrency(),
                            due),
                    ReminderMessages.occurrenceUrl(occurrence.getId()));
        }
        return planned;
    }
}
