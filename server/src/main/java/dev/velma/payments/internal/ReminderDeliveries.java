package dev.velma.payments.internal;

import dev.velma.notifications.NotificationMessage;
import dev.velma.notifications.NotificationService;
import dev.velma.payments.domain.PlannedReminder;
import dev.velma.payments.domain.ReminderPolicy;
import dev.velma.payments.domain.ReminderWindow;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Component;

/**
 * Schedules one planned reminder when its moment is inside the window of the run: the send date within
 * the horizon and the moment not older than the past window. The deduplication key is the key of the
 * planned reminder, so a repeated or concurrent run never creates a second delivery.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class ReminderDeliveries {

    private final NotificationService notifications;

    /** Returns 1 when a delivery was handed to the notification module (a duplicate counts), otherwise 0. */
    int schedule(ReminderContext context, PlannedReminder reminder, ReminderText text) {
        Instant sendAt = reminder.sendAt(context.zone());
        Instant oldest = context.now().minus(context.pastWindow());
        var window = new ReminderWindow(context.today(), context.horizonDays(), 0);
        boolean inWindow = ReminderPolicy.isWithinHorizon(reminder, window) && !sendAt.isBefore(oldest);

        return inWindow ? hand(context, reminder, text, sendAt) : 0;
    }

    private int hand(ReminderContext context, PlannedReminder reminder, ReminderText text, Instant sendAt) {
        int handed = 0;
        try {
            var message = new NotificationMessage(context.person(), text.messageKey(), text.parameters(), text.url());
            notifications.schedule(message, sendAt, reminder.dedupKey());
            handed = 1;
        } catch (IllegalArgumentException | DataAccessException failure) {
            log.warn("Could not schedule the payment reminder {}.", reminder.dedupKey(), failure);
        }

        return handed;
    }
}
