package dev.velma.tasks;

/**
 * The state of one occurrence of a repeating task. A stored status is {@link #COMPLETED} or {@link
 * #SKIPPED}; an occurrence without a stored row is {@link #OPEN}.
 */
public enum OccurrenceStatus {
    OPEN,
    COMPLETED,
    SKIPPED
}
