package dev.velma.tasks.internal;

import dev.velma.tasks.OccurrenceStatus;
import dev.velma.tasks.TaskOccurrence;
import dev.velma.tasks.TaskSchedule;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.Comparator;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/** Builds one occurrence of a repeating task and defines the display order of a listing. */
@Component
@RequiredArgsConstructor
class TaskOccurrenceMapper {

    private static final Comparator<Instant> NULLABLE_INSTANT_ORDER = Comparator.nullsFirst(Comparator.naturalOrder());

    static final Comparator<TaskOccurrence> ORDER = Comparator.comparing(TaskOccurrence::date)
            .thenComparing(TaskOccurrence::start, NULLABLE_INSTANT_ORDER)
            .thenComparing(TaskOccurrence::taskId);

    private final Clock clock;

    TaskOccurrence of(TaskEntity task, TaskSchedule schedule, LocalDate date, OccurrenceStatus status) {
        ZoneId zone = schedule.zone();
        @Nullable Instant start = null;
        @Nullable Instant end = null;
        Instant deadline;
        switch (schedule) {
            case TaskSchedule.None none -> throw new IllegalStateException("A repeating task has a schedule.");
            case TaskSchedule.AllDay allDay ->
                deadline = date.plusDays(1).atStartOfDay(zone).toInstant();
            case TaskSchedule.Point point -> {
                LocalTime time = point.startAt().toLocalTime();
                start = date.atTime(time).atZone(zone).toInstant();
                deadline = start;
            }
            case TaskSchedule.Span span -> {
                LocalTime startTime = span.startAt().toLocalTime();
                LocalTime endTime = span.endAt().toLocalTime();
                Instant resolvedStart = date.atTime(startTime).atZone(zone).toInstant();
                Instant resolvedEnd = date.atTime(endTime).atZone(zone).toInstant();
                // A local start in a DST gap moves forward by the length of the gap, so it can pass a
                // valid local end; an occurrence never ends before it starts.
                Instant spanEnd = resolvedEnd.isBefore(resolvedStart) ? resolvedStart : resolvedEnd;
                start = resolvedStart;
                end = spanEnd;
                deadline = spanEnd;
            }
        }

        boolean overdue = status == OccurrenceStatus.OPEN && !clock.instant().isBefore(deadline);
        return new TaskOccurrence(task.getId(), date, status, start, end, overdue);
    }
}
