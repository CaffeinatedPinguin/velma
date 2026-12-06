package dev.velma.tasks;

/** The priority of a task; a request without a priority creates a task with {@link #NONE}. */
public enum TaskPriority {
    NONE(0),
    LOW(1),
    MEDIUM(2),
    HIGH(3);

    private final int rank;

    TaskPriority(int rank) {
        this.rank = rank;
    }

    /** The explicit domain order stored in the database for filtering and sorting. */
    public int rank() {
        return rank;
    }
}
