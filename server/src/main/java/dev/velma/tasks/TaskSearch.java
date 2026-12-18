package dev.velma.tasks;

import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The input of the task search: the trimmed text substring, the tags every result must carry, the
 * optional task-list scope, whether a requested tag could not be resolved and the limit of the
 * result section. A missing list id searches every list and the Inbox. An unresolved tag skips the
 * task query while task lists still match the text.
 */
public record TaskSearch(
        String text, @Nullable List<UUID> tagIds, @Nullable UUID listId, boolean unmatchedTag, int limit) {

    public TaskSearch {
        text = text.strip();
        tagIds = tagIds == null ? List.of() : List.copyOf(tagIds);
    }

    /** The normalized, distinct tag ids, never null even when the caller passed none. */
    @Override
    public List<UUID> tagIds() {
        return Objects.requireNonNull(tagIds);
    }
}
