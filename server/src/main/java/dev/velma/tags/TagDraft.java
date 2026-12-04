package dev.velma.tags;

import org.jspecify.annotations.Nullable;

/**
 * The input of a tag create or rename. The constructor is the single place a name becomes its
 * stored form; the service checks the length of that normalized value.
 */
public record TagDraft(String name, @Nullable TagColor color) {

    public TagDraft {
        name = TagNames.normalize(name);
    }
}
