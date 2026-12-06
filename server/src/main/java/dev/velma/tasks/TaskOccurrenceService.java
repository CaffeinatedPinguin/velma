package dev.velma.tasks;

import dev.velma.identity.PersonId;
import dev.velma.notifications.NotificationService;
import dev.velma.tasks.internal.TaskOccurrenceStore;
import dev.velma.web.ApiException;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/** The public occurrence service: the series of a person's repeating tasks and their statuses. */
@Slf4j
@Service
@RequiredArgsConstructor
public class TaskOccurrenceService {

    /** The longest occurrence window, counted inclusively. */
    public static final int MAX_OCCURRENCE_WINDOW_DAYS = 93;

    private static final String STATUS_POINTER = "/status";

    private final TaskOccurrenceStore store;

    private final NotificationService notifications;

    /** The occurrences of the person's repeating tasks in the inclusive window of at most 93 days. */
    public List<TaskOccurrence> occurrences(PersonId person, LocalDate from, LocalDate to) {
        if (to.isBefore(from) || ChronoUnit.DAYS.between(from, to) + 1 > MAX_OCCURRENCE_WINDOW_DAYS) {
            log.debug("Rejected the occurrence window {}..{} of person {}.", from, to, person.value());
            throw TaskError.INVALID_OCCURRENCE_WINDOW.exception();
        }
        return store.occurrences(person, from, to);
    }

    /** Marks one occurrence as completed or skipped, replacing a previous status of that date. */
    public TaskOccurrence setOccurrenceStatus(PersonId person, UUID taskId, LocalDate date, OccurrenceStatus status) {
        requireSettled(person, taskId, status);
        TaskOccurrence occurrence = store.setStatus(person, taskId, date, status);
        int removed = notifications.cancel(person, TaskReminders.occurrencePrefix(taskId, date));
        log.info(
                "Cancelled {} reminder deliveries of occurrence {} of task {} of person {}.",
                removed,
                date,
                taskId,
                person.value());
        log.info("Set occurrence {} of task {} of person {} to {}.", date, taskId, person.value(), status);
        return occurrence;
    }

    /** Returns one occurrence to the open state; a date without a stored status is not an error. */
    public void clearOccurrenceStatus(PersonId person, UUID taskId, LocalDate date) {
        store.clearStatus(person, taskId, date);
        log.info("Cleared occurrence {} of task {} of person {}.", date, taskId, person.value());
    }

    private static void requireSettled(PersonId person, UUID taskId, OccurrenceStatus status) {
        if (status == OccurrenceStatus.OPEN) {
            log.debug("Rejected the open status for an occurrence of task {} of person {}.", taskId, person.value());
            throw ApiException.atField(TaskError.OCCURRENCE_STATUS_INVALID, STATUS_POINTER);
        }
    }
}
