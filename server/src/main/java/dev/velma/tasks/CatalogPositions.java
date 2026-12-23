package dev.velma.tasks;

import java.util.List;
import java.util.function.ObjIntConsumer;
import java.util.function.Predicate;

/**
 * The position rule shared by the task catalogs: positions are dense from 1 to N. The service checks
 * a requested position, the store turns it into an index and renumbers the catalog after a change.
 */
public final class CatalogPositions {

    public static final int FIRST_POSITION = 1;

    private CatalogPositions() {}

    /**
     * The zero-based insert index of a target position in a catalog without the moved item; a target
     * above the catalog size clamps to the end and one below the first position clamps to the start.
     * Comparing before subtracting keeps {@link Integer#MIN_VALUE} from overflowing.
     */
    public static int insertIndex(int targetPosition, int catalogSize) {
        if (targetPosition <= FIRST_POSITION) {
            return 0;
        }

        return Math.min(targetPosition - FIRST_POSITION, catalogSize);
    }

    /** The index of the first item matching the predicate, or -1 when nothing matches. */
    public static <T> int indexOf(List<T> ordered, Predicate<T> matches) {
        for (int index = 0; index < ordered.size(); index++) {
            if (matches.test(ordered.get(index))) {
                return index;
            }
        }

        return -1;
    }

    /** Rewrites the positions of the ordered items to 1..N. */
    public static <T> void renumber(List<T> ordered, ObjIntConsumer<T> moveTo) {
        int position = FIRST_POSITION;
        for (T item : ordered) {
            moveTo.accept(item, position);
            position++;
        }
    }
}
