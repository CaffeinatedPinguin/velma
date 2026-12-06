package dev.velma.tasks.internal;

import dev.velma.tasks.OccurrenceStatus;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Reads the settled occurrence statuses of one page of tasks in a single query. */
@Component
@RequiredArgsConstructor
class TaskReminderStatuses {

    /** The status query spans a little more than the window, because each task has its own zone. */
    private static final int ZONE_SLACK_DAYS = 2;

    private final TaskOccurrenceStatusRepository statuses;

    Map<String, OccurrenceStatus> settled(List<UUID> taskIds, TaskReminderWindow window) {
        LocalDate firstDate = window.from().atZone(ZoneOffset.UTC).toLocalDate().minusDays(ZONE_SLACK_DAYS);
        LocalDate lastDate = window.to().atZone(ZoneOffset.UTC).toLocalDate().plusDays(ZONE_SLACK_DAYS);
        return statuses.findAllByTaskIdInAndOccurrenceDateBetween(taskIds, firstDate, lastDate).stream()
                .collect(Collectors.toMap(
                        row -> occurrenceKey(row.getTaskId(), row.getOccurrenceDate()),
                        TaskOccurrenceStatusEntity::getStatus));
    }

    static String occurrenceKey(UUID taskId, LocalDate date) {
        return taskId + "|" + date;
    }
}
