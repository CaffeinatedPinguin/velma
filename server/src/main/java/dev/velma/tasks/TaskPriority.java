package dev.velma.tasks;

/** The priority of a task; a request without a priority creates a task with {@link #NONE}. */
public enum TaskPriority {
    NONE,
    LOW,
    MEDIUM,
    HIGH
}
