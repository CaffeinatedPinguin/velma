package dev.velma.payments.internal;

import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.PlannedReminder;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ReminderPolicy;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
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
        int planned = 0;
        if (day != null && !status.isSettled()) {
            UUID id = occurrence.getId();
            PlannedReminder reminder = ReminderPolicy.snooze(id, day);
            planned = deliveries.schedule(context, reminder, textOf(occurrence, service, ReminderKind.USER_SNOOZE));
        }

        return planned;
    }

    /** The text of a reminder about an occurrence: its title, amount and due date, opening its screen. */
    static ReminderText textOf(
            PaymentOccurrenceEntity occurrence, @Nullable PaymentServiceEntity service, ReminderKind kind) {
        String title = titleOf(occurrence, service);
        BigDecimal amount = occurrence.getAmount();
        String url = ReminderMessages.occurrenceUrl(occurrence.getId());

        return new ReminderText(kind, title, amount, occurrence.getCurrency(), occurrence.getDueDate(), url);
    }

    /** The own title of the occurrence, else the title of its service. */
    static String titleOf(PaymentOccurrenceEntity occurrence, @Nullable PaymentServiceEntity service) {
        String own = occurrence.getTitle();
        String fallback = service == null ? "" : service.getTitle();

        return own != null ? own : fallback;
    }
}
