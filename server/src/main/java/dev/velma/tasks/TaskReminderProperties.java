package dev.velma.tasks;

import java.time.Duration;
import java.util.Objects;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The operator settings of the task reminder run. Defaults live only in {@code application.yml}; the
 * constructor rejects settings that would stop the run from making progress.
 */
@ConfigurationProperties(prefix = "velma.tasks.reminders")
public record TaskReminderProperties(Duration period, Duration pastWindow, Duration futureWindow, int batchSize) {

    public TaskReminderProperties {
        requirePositive(period, "velma.tasks.reminders.period");
        requirePositive(pastWindow, "velma.tasks.reminders.past-window");
        requirePositive(futureWindow, "velma.tasks.reminders.future-window");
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
