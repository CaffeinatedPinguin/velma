package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.notifications.NotificationService;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ReminderPolicy;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Cancels the pending deliveries that a state change made pointless, by the narrowest key prefix, in the
 * transaction of the change (the caller's transaction must be active). Deliveries already sent stay. The
 * prefixes come only from {@link ReminderPolicy}.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class ReminderCancellations {

    private final NotificationService notifications;

    /** The pending "remind me later" delivery of the occurrence, whatever its day. */
    void snoozeOf(PersonId owner, UUID occurrenceId) {
        cancel(owner, ReminderPolicy.occurrencePrefix(ReminderKind.USER_SNOOZE, occurrenceId));
    }

    void cancel(PersonId owner, String prefix) {
        int removed = notifications.cancel(owner, prefix);
        if (removed > 0) {
            log.info(
                    "Cancelled {} pending payment reminders with prefix {} of person {}.",
                    removed,
                    prefix,
                    owner.value());
        }
    }
}
