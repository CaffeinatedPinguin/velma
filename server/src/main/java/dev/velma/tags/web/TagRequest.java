package dev.velma.tags.web;

import dev.velma.tags.TagColor;
import dev.velma.tags.TagDraft;
import dev.velma.tags.TagNames;
import io.swagger.v3.oas.annotations.media.Schema;
import org.jspecify.annotations.Nullable;

/** The body of creating or renaming a tag; the stored name is decided by {@link TagDraft}. */
record TagRequest(
        @Schema(
                description = "The tag name; edges are trimmed and one leading # is removed",
                example = "Praca",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = TagNames.NAME_MIN_LENGTH,
                maxLength = TagNames.NAME_MAX_LENGTH)
        String name,

        @Schema(description = "The palette token of the tag; null means no color", enumAsRef = true) @Nullable
        TagColor color) {

    TagDraft toDraft() {
        return new TagDraft(name, color);
    }
}
