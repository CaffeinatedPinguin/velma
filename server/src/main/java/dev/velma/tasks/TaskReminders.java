package dev.velma.tasks;

import dev.velma.identity.PersonId;
import dev.velma.web.ApiException;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;

/**
 * The rules and keys of task reminders: the input values of one task are validated by the domain,
 * and the boundary adds the limit of the value count and the schedule rule. The deduplication keys
 * of the notification deliveries stay in one place.
 */
@Slf4j
public final class TaskReminders {

    /** The message key of every task reminder delivery. */
    public static final String MESSAGE_KEY = "task.reminder";

    private static final String POINTER = "/reminders";

    private TaskReminders() {}

    /**
     * Validates the raw minutes of a task and returns the reminders sorted ascending.
     *
     * @throws ApiException with {@link TaskError#INVALID_REMINDER} for a null, repeated,
     *     out-of-range or over-limit value set and with {@link TaskError#REMINDER_REQUIRES_SCHEDULE}
     *     or {@link TaskError#REMINDER_NOT_ALLOWED_FOR_RANGE} when the schedule cannot carry them
     */
    public static List<TaskReminder> validated(PersonId person, List<Integer> minutes, TaskSchedule schedule) {
        if (minutes.size() > TaskDraft.REMINDER_LIMIT) {
            throw rejected(person, TaskError.INVALID_REMINDER);
        }

        List<TaskReminder> reminders;
        try {
            reminders = TaskReminder.create(minutes);
        } catch (IllegalArgumentException invalid) {
            throw rejected(person, TaskError.INVALID_REMINDER, invalid);
        }

        if (reminders.isEmpty()) {
            return reminders;
        }

        if (!TaskReminder.supports(schedule)) {
            TaskError error = schedule instanceof TaskSchedule.None
                    ? TaskError.REMINDER_REQUIRES_SCHEDULE
                    : TaskError.REMINDER_NOT_ALLOWED_FOR_RANGE;

            throw rejected(person, error);
        }

        return reminders.stream()
                .sorted(Comparator.comparingInt(TaskReminder::minutesBefore))
                .toList();
    }

    /** The prefix of every reminder delivery of one task. */
    public static String taskPrefix(UUID taskId) {
        return "TASK:" + taskId + ":";
    }

    /** The prefix of every reminder delivery of one occurrence of a repeating task. */
    public static String occurrencePrefix(UUID taskId, LocalDate occurrence) {
        return taskPrefix(taskId) + occurrence + ":";
    }

    /** The deduplication key of one reminder of one occurrence. */
    public static String deliveryKey(UUID taskId, LocalDate occurrence, int minutesBefore) {
        return occurrencePrefix(taskId, occurrence) + minutesBefore;
    }

    private static ApiException rejected(PersonId person, TaskError error) {
        log.debug("Rejected the task reminders of person {}: {}.", person.value(), error.getCode());
        return ApiException.atField(error, POINTER);
    }

    private static ApiException rejected(PersonId person, TaskError error, Throwable cause) {
        ApiException rejected = rejected(person, error);
        rejected.initCause(cause);

        return rejected;
    }
}
