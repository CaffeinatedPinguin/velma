package dev.velma.tasks.domain;

import dev.velma.tasks.TaskSchedule;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Objects;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** Validates the raw schedule fields and builds the matching {@link TaskSchedule}. */
public final class TaskSchedulePolicy {

    private static final String END_DATE_EXCLUSIVE = "endDateExclusive";

    private static final String START_AT = "startAt";

    private static final String END_AT = "endAt";

    private TaskSchedulePolicy() {}

    /** Builds a schedule or returns the violation that rejects the draft. */
    public static TaskScheduleResult create(TaskScheduleDraft draft) {
        Optional<TaskScheduleViolation> violation = inputViolation(draft);
        if (violation.isPresent()) {
            return new TaskScheduleResult.Rejected(violation.get());
        }
        return new TaskScheduleResult.Created(scheduleOf(draft));
    }

    /**
     * Rejects a draft that is used to build a schedule outside {@link #create}: the required fields,
     * the shape rule and the local order of a range, but not the zone rules. A schedule read from a
     * stored row therefore still builds when its local time now falls into a DST gap.
     */
    public static void require(TaskScheduleDraft draft) {
        storedViolation(draft).ifPresent(violation -> {
            throw new IllegalArgumentException(violation.toString());
        });
    }

    private static Optional<TaskScheduleViolation> inputViolation(TaskScheduleDraft draft) {
        requireDraftFields(draft);
        return shapeViolation(draft)
                .or(() -> gapViolation(draft))
                .or(() -> rangeViolation(draft))
                .or(() -> instantRangeViolation(draft));
    }

    private static Optional<TaskScheduleViolation> storedViolation(TaskScheduleDraft draft) {
        requireDraftFields(draft);
        return shapeViolation(draft).or(() -> rangeViolation(draft));
    }

    private static void requireDraftFields(TaskScheduleDraft draft) {
        Objects.requireNonNull(draft, "draft");
        Objects.requireNonNull(draft.zone(), "zone");
    }

    private static TaskSchedule scheduleOf(TaskScheduleDraft draft) {
        LocalDate startDate = draft.startDate();
        if (startDate == null) {
            return timedScheduleOf(draft);
        }
        return new TaskSchedule.AllDay(startDate, draft.endDateExclusive(), draft.zone());
    }

    private static TaskSchedule timedScheduleOf(TaskScheduleDraft draft) {
        LocalDateTime startAt = draft.startAt();
        if (startAt == null) {
            return new TaskSchedule.None(draft.zone());
        }
        return spanOrPointOf(startAt, draft);
    }

    private static TaskSchedule spanOrPointOf(LocalDateTime startAt, TaskScheduleDraft draft) {
        LocalDateTime endAt = draft.endAt();
        return endAt == null
                ? new TaskSchedule.Point(startAt, draft.zone())
                : new TaskSchedule.Span(startAt, endAt, draft.zone());
    }

    private static Optional<TaskScheduleViolation> shapeViolation(TaskScheduleDraft draft) {
        return mixedViolation(draft).or(() -> orphanEndDateViolation(draft)).or(() -> orphanEndAtViolation(draft));
    }

    private static Optional<TaskScheduleViolation> mixedViolation(TaskScheduleDraft draft) {
        boolean hasDates = draft.startDate() != null || draft.endDateExclusive() != null;
        boolean hasTimes = draft.startAt() != null || draft.endAt() != null;
        if (!hasDates || !hasTimes) {
            return Optional.empty();
        }
        String field = timedFieldOf(draft);
        return Optional.of(TaskScheduleViolation.shape(field));
    }

    private static String timedFieldOf(TaskScheduleDraft draft) {
        return draft.startAt() == null ? END_AT : START_AT;
    }

    private static Optional<TaskScheduleViolation> orphanEndDateViolation(TaskScheduleDraft draft) {
        boolean orphanEnd = draft.endDateExclusive() != null && draft.startDate() == null;
        return orphanEnd ? Optional.of(TaskScheduleViolation.shape(END_DATE_EXCLUSIVE)) : Optional.empty();
    }

    private static Optional<TaskScheduleViolation> orphanEndAtViolation(TaskScheduleDraft draft) {
        boolean orphanEnd = draft.endAt() != null && draft.startAt() == null;
        return orphanEnd ? Optional.of(TaskScheduleViolation.shape(END_AT)) : Optional.empty();
    }

    private static Optional<TaskScheduleViolation> gapViolation(TaskScheduleDraft draft) {
        return gapFieldOf(draft).map(TaskScheduleViolation::shape);
    }

    private static Optional<String> gapFieldOf(TaskScheduleDraft draft) {
        if (isGap(draft.startAt(), draft.zone())) {
            return Optional.of(START_AT);
        }
        return isGap(draft.endAt(), draft.zone()) ? Optional.of(END_AT) : Optional.empty();
    }

    private static boolean isGap(@Nullable LocalDateTime moment, ZoneId zone) {
        return moment != null && TaskScheduleResolver.resolve(moment, zone).isEmpty();
    }

    private static Optional<TaskScheduleViolation> rangeViolation(TaskScheduleDraft draft) {
        if (draft.startDate() != null) {
            return allDayRangeViolation(draft);
        }
        return timedRangeViolation(draft);
    }

    private static Optional<TaskScheduleViolation> allDayRangeViolation(TaskScheduleDraft draft) {
        LocalDate endDateExclusive = draft.endDateExclusive();
        if (endDateExclusive == null) {
            return Optional.empty();
        }
        return endDateExclusive.isAfter(draft.startDate())
                ? Optional.empty()
                : Optional.of(TaskScheduleViolation.range(END_DATE_EXCLUSIVE));
    }

    private static Optional<TaskScheduleViolation> timedRangeViolation(TaskScheduleDraft draft) {
        LocalDateTime startAt = draft.startAt();
        if (startAt == null) {
            return Optional.empty();
        }
        return localRangeViolation(startAt, draft.endAt());
    }

    private static Optional<TaskScheduleViolation> localRangeViolation(
            LocalDateTime startAt, @Nullable LocalDateTime endAt) {
        if (endAt == null) {
            return Optional.empty();
        }
        return endAt.isAfter(startAt) ? Optional.empty() : Optional.of(TaskScheduleViolation.range(END_AT));
    }

    private static Optional<TaskScheduleViolation> instantRangeViolation(TaskScheduleDraft draft) {
        LocalDateTime startAt = draft.startAt();
        LocalDateTime endAt = draft.endAt();
        if (startAt == null || endAt == null) {
            return Optional.empty();
        }
        Optional<Instant> start = TaskScheduleResolver.resolve(startAt, draft.zone());
        Optional<Instant> end = TaskScheduleResolver.resolve(endAt, draft.zone());
        Instant startInstant = start.orElse(null);
        Instant endInstant = end.orElse(null);
        boolean ordered = startInstant == null || endInstant == null || endInstant.isAfter(startInstant);
        return ordered ? Optional.empty() : Optional.of(TaskScheduleViolation.range(END_AT));
    }
}
