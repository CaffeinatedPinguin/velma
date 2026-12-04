package dev.velma.tags.internal;

import dev.velma.tags.Tag;

/** Maps the tag entity to the public record; the entity never leaves {@code internal}. */
final class TagMapper {

    private TagMapper() {}

    static Tag toTag(TagEntity entity) {
        return new Tag(entity.getId(), entity.getName(), entity.getColor(), 0L);
    }
}
