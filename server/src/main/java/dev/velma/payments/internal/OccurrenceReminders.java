package dev.velma.payments.internal;

import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ReminderPolicy;
import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/** The "remind me later" reminder of an occurrence, shared by the planners of services and of one-off payments. */
final class OccurrenceReminders {

    private OccurrenceReminders() {}

    /** Schedules the reminder of the chosen day of an open occurrence; 0 without one. */
    static int snooze(
            PaymentOccurrenceEntity occurrence,
            @Nullable PaymentServiceEntity service,
            ReminderDeliveries deliveries,
            ReminderContext context) {
        LocalDate day = occurrence.getReminderAt();
        PaymentStatus status = occurrence.getStatus();
        if (day == null || status.isSettled()) {
            return 0;
        }
        return deliveries.schedule(
                context,
                ReminderPolicy.snooze(occurrence.getId(), day),
                ReminderMessages.keyOf(ReminderKind.USER_SNOOZE),
                ReminderMessages.parameters(
                        titleOf(occurrence, service),
                        occurrence.getAmount(),
                        occurrence.getCurrency(),
                        occurrence.getDueDate()),
                ReminderMessages.occurrenceUrl(occurrence.getId()));
    }

    /** The own title of the occurrence, else the title of its service. */
    static String titleOf(PaymentOccurrenceEntity occurrence, @Nullable PaymentServiceEntity service) {
        String own = occurrence.getTitle();
        if (own != null) {
            return own;
        }
        return service == null ? "" : service.getTitle();
    }
}
