package dev.velma.tags;

import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * One tag of a person's catalog. The color is a palette token or {@code null} for no color; the
 * usage count is the number of notes, tasks and payments that carry the tag.
 */
public record Tag(UUID id, String name, @Nullable TagColor color, long usageCount) {

    /** The same tag with the given usage count. */
    public Tag withUsageCount(long usageCount) {
        return new Tag(id, name, color, usageCount);
    }
}
