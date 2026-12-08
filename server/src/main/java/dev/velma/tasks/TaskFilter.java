package dev.velma.tasks;

import java.time.LocalDate;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The raw, unvalidated filters of the task list. A request may combine them with AND; the service
 * turns them into a {@link dev.velma.tasks.internal.TaskListing}, which checks the combinations and
 * converts the dates in the effective zone of the person.
 */
public record TaskFilter(
        @Nullable UUID listId,
        @Nullable Boolean inbox,
        @Nullable String state,
        @Nullable LocalDate dueFrom,
        @Nullable LocalDate dueTo,
        @Nullable Boolean overdue,
        @Nullable UUID tagId,
        @Nullable LocalDate completedFrom,
        @Nullable LocalDate completedTo) {}
