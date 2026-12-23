package dev.velma.payments;

import java.time.Duration;
import java.util.Objects;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The operator settings of payment reminders. Defaults live only in {@code application.yml}.
 *
 * <p>A reminder goes out at midnight of its send date. It is planned when its send date is at most
 * {@code horizonDays} days ahead, and it is still sent when its moment passed at most {@code pastWindow}
 * ago (a run that was down, a "remind me later" for today); an older moment is dropped, so enabling a kind
 * or adding an old service never floods the person. The past window cannot exceed the retention of the
 * notification rows, because an older delivery would be removed and planned again.
 *
 * @param horizonDays how many days ahead the send date of a reminder may lie
 * @param pastWindow how long after its moment a reminder is still sent
 * @param notificationRetention the retention of the notification rows
 */
@ConfigurationProperties(prefix = "velma.payments.reminders")
public record PaymentReminderProperties(int horizonDays, Duration pastWindow, Duration notificationRetention) {

    public PaymentReminderProperties {
        if (horizonDays < 1) {
            throw new IllegalArgumentException("velma.payments.reminders.horizon-days must be at least one.");
        }

        Objects.requireNonNull(pastWindow, "velma.payments.reminders.past-window");
        Objects.requireNonNull(notificationRetention, "velma.payments.reminders.notification-retention");
        if (pastWindow.isNegative() || pastWindow.isZero()) {
            throw new IllegalArgumentException("velma.payments.reminders.past-window must be positive.");
        }

        if (pastWindow.compareTo(notificationRetention) > 0) {
            throw new IllegalArgumentException(
                    "velma.payments.reminders.past-window must not exceed the notification retention.");
        }
    }
}
