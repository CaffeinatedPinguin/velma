package dev.velma.notes;

import org.jspecify.annotations.Nullable;

/**
 * One flag change of a note: exactly one of the two values is set. The service rejects a change with
 * both values or with neither one.
 */
public record NoteFlagChange(
        @Nullable Boolean pinned, @Nullable Boolean archived) {

    /** Whether the change carries exactly one flag, as the API requires. */
    public boolean isValid() {
        return (pinned == null) != (archived == null);
    }
}
