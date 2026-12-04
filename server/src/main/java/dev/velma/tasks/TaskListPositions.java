package dev.velma.tasks;

/**
 * The position rule of one person's task-list catalog: positions are dense from 1 to N and include
 * the archived lists. The service checks a requested position, the store turns it into an index.
 */
public final class TaskListPositions {

    public static final int FIRST_POSITION = 1;

    private TaskListPositions() {}

    /**
     * The zero-based insert index of a target position in a catalog without the moved list; a target
     * above the catalog size clamps to the end.
     */
    public static int insertIndex(int targetPosition, int catalogSize) {
        return Math.min(targetPosition - FIRST_POSITION, catalogSize);
    }
}
