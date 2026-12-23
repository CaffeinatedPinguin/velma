package dev.velma.tasks.internal;

import dev.velma.tasks.OccurrenceStatus;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * Reads the settled occurrence statuses of one task. The query spans the generation window widened
 * by the longest reminder of the task, because an occurrence outside the window can still fire
 * inside it; the zone slack covers the zone of each task.
 */
@Component
@RequiredArgsConstructor
class TaskReminderStatuses {

    private static final int ZONE_SLACK_DAYS = 2;

    private final TaskOccurrenceStatusRepository statuses;

    Map<String, OccurrenceStatus> settled(UUID taskId, TaskReminderWindow window, int maxMinutesBefore) {
        Instant widenedTo = window.to().plus(Duration.ofMinutes(maxMinutesBefore));
        LocalDate firstDate = window.from().atZone(ZoneOffset.UTC).toLocalDate().minusDays(ZONE_SLACK_DAYS);
        LocalDate lastDate = widenedTo.atZone(ZoneOffset.UTC).toLocalDate().plusDays(ZONE_SLACK_DAYS);

        return statuses.findAllByTaskIdAndOccurrenceDateBetween(taskId, firstDate, lastDate).stream()
                .collect(Collectors.toMap(
                        row -> occurrenceKey(row.getTaskId(), row.getOccurrenceDate()),
                        TaskOccurrenceStatusEntity::getStatus));
    }

    static String occurrenceKey(UUID taskId, LocalDate date) {
        return taskId + "|" + date;
    }
}
