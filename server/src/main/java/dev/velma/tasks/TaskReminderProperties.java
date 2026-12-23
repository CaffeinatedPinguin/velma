package dev.velma.tasks;

import java.time.Duration;
import java.util.Objects;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The operator settings of the task reminder run. Defaults live only in {@code application.yml}; the
 * constructor rejects settings that would stop the run from making progress.
 *
 * <p>The reminder of one task reaches at most {@link TaskReminder#MAX_MINUTES_BEFORE} minutes back
 * from its reference moment, so the future window must cover that span plus one run period; a shorter
 * window would never plan the longest reminder. The past window cannot exceed the retention of the
 * notification rows ({@code velma.notifications.retention}, bound here as
 * {@code notification-retention}), because a delivery older than the retention would be removed before
 * it is planned.
 */
@ConfigurationProperties(prefix = "velma.tasks.reminders")
public record TaskReminderProperties(
        Duration period, Duration pastWindow, Duration futureWindow, Duration notificationRetention, int batchSize) {

    private static final Duration LONGEST_REMINDER = Duration.ofMinutes(TaskReminder.MAX_MINUTES_BEFORE);

    public TaskReminderProperties {
        requirePositive(period, "velma.tasks.reminders.period");
        requirePositive(pastWindow, "velma.tasks.reminders.past-window");
        requirePositive(futureWindow, "velma.tasks.reminders.future-window");
        requirePositive(notificationRetention, "velma.tasks.reminders.notification-retention");
        if (futureWindow.compareTo(period.plus(LONGEST_REMINDER)) < 0) {
            throw new IllegalArgumentException("velma.tasks.reminders.future-window must cover the longest reminder of "
                    + TaskReminder.MAX_MINUTES_BEFORE + " minutes plus one period.");
        }

        if (pastWindow.compareTo(notificationRetention) > 0) {
            throw new IllegalArgumentException(
                    "velma.tasks.reminders.past-window must not exceed the notification retention.");
        }

        if (batchSize < 1) {
            throw new IllegalArgumentException("velma.tasks.reminders.batch-size must be at least one.");
        }
    }

    private static void requirePositive(Duration duration, String name) {
        Objects.requireNonNull(duration, name);
        if (duration.isNegative() || duration.isZero()) {
            throw new IllegalArgumentException(name + " must be positive.");
        }
    }
}
