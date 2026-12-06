package dev.velma.tasks.internal;

import java.util.UUID;

/** One row of the task usage query: the number of tasks of a tag. */
public record TagUsageCount(UUID tagId, long count) {}
