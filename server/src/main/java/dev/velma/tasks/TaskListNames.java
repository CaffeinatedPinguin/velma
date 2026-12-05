package dev.velma.tasks;

import org.jspecify.annotations.Nullable;

/**
 * The task-list name rule shared by the HTTP adapter and the service: strip the edges and keep 1–120
 * code points. The stored name is the stripped value.
 */
public final class TaskListNames {

    public static final int NAME_MIN_LENGTH = 1;

    public static final int NAME_MAX_LENGTH = 120;

    private TaskListNames() {}

    /** The stored form of a name; a missing value becomes the empty string that validation rejects. */
    public static String normalize(@Nullable String value) {
        return value == null ? "" : value.strip();
    }

    /** Whether the normalized name holds 1–120 characters; one code point is one character. */
    public static boolean isValid(String name) {
        int length = name.codePointCount(0, name.length());
        return length >= NAME_MIN_LENGTH && length <= NAME_MAX_LENGTH;
    }
}
