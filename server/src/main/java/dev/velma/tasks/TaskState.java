package dev.velma.tasks;

/** The state filter of the task list; {@link #ALL} does not narrow the result. */
public enum TaskState {
    /** Open, not archived tasks; the default filter. */
    OPEN,
    /** Completed, not archived tasks. */
    COMPLETED,
    /** Archived tasks, whatever their completion. */
    ARCHIVED,
    /** Every task of the person. */
    ALL
}
