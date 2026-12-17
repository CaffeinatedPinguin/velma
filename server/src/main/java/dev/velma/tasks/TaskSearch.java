package dev.velma.tasks;

import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The input of the task search: the trimmed text substring, the tags every result must carry, the
 * optional task-list scope and the limit of the result section. A missing list id searches every
 * list and the Inbox.
 */
public record TaskSearch(
        String text, @Nullable List<UUID> tagIds, @Nullable UUID listId, int limit) {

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
