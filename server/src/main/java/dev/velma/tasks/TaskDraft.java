package dev.velma.tasks;

import dev.velma.tags.TagError;
import dev.velma.web.ApiException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The input of a task create or replace. The constructor is the single place the stored text and the
 * tag set get their final form: the title and the description are stripped, an empty description is
 * no description, a missing priority is {@link TaskPriority#NONE} and repeated tag ids collapse into
 * one. The service checks the lengths and the schedule.
 */
public record TaskDraft(
        String title,
        @Nullable String description,
        @Nullable TaskPriority priority,
        @Nullable UUID listId,
        @Nullable List<UUID> tagIds,
        @Nullable LocalDate startDate,
        @Nullable LocalDate endDateExclusive,
        @Nullable LocalDateTime startAt,
        @Nullable LocalDateTime endAt,
        @Nullable String zone,
        @Nullable Recurrence recurrence,
        @Nullable List<Integer> reminders) {

    public static final int TITLE_MIN_LENGTH = 1;

    public static final int TITLE_MAX_LENGTH = 255;

    public static final int DESCRIPTION_MAX_LENGTH = 1_000_000;

    public static final int TAG_LIMIT = 20;

    /** The largest number of reminder values of one task. */
    public static final int REMINDER_LIMIT = 10;

    public TaskDraft {
        title = strip(title);
        description = stripToNull(description);
        priority = priority == null ? TaskPriority.NONE : priority;
        tagIds = distinct(tagIds);
        // The values keep their input shape (including nulls and repeats) so the service can map every
        // invalid reminder to its own error instead of an exception from an immutable copy.
        reminders = reminders == null ? List.of() : Collections.unmodifiableList(new ArrayList<>(reminders));
    }

    /** The normalized priority, never null even when the request omitted it. */
    @Override
    public TaskPriority priority() {
        return Objects.requireNonNull(priority);
    }

    /** The normalized, distinct tag ids, never null even when the request omitted them. */
    @Override
    public List<UUID> tagIds() {
        return Objects.requireNonNull(tagIds);
    }

    /** The raw reminder minutes, never null even when the request omitted them. */
    @Override
    public List<Integer> reminders() {
        return Objects.requireNonNull(reminders);
    }

    /** Whether the raw schedule fields describe any schedule at all. */
    public boolean hasSchedule() {
        return startDate != null || endDateExclusive != null || startAt != null || endAt != null;
    }

    /** The raw schedule fields in the shape the schedule factory takes. */
    public TaskSchedule.Fields scheduleFields() {
        return new TaskSchedule.Fields(startDate, endDateExclusive, startAt, endAt);
    }

    private static String strip(@Nullable String value) {
        return value == null ? "" : value.strip();
    }

    private static @Nullable String stripToNull(@Nullable String value) {
        if (value == null) {
            return null;
        }

        String stripped = value.strip();
        return stripped.isEmpty() ? null : stripped;
    }

    private static List<UUID> distinct(@Nullable List<UUID> ids) {
        if (ids == null) {
            return List.of();
        }

        for (UUID id : ids) {
            if (id == null) {
                throw ApiException.atField(TagError.TAG_NOT_FOUND, "/tags");
            }
        }

        List<UUID> unique = List.copyOf(new LinkedHashSet<>(ids));
        if (unique.size() > TAG_LIMIT) {
            throw ApiException.atField(TaskError.TASK_TAGS_TOO_MANY, "/tags");
        }

        return unique;
    }
}
