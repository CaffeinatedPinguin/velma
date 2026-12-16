package dev.velma.search.web;

import dev.velma.tags.Tag;
import dev.velma.tags.TagColor;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** One matching tag of the person as the API returns it. */
record SearchTagResponse(
        @Schema(description = "The tag id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(description = "The stored tag name", example = "Praca", requiredMode = Schema.RequiredMode.REQUIRED)
        String name,

        @Schema(description = "The palette token of the tag; null means no color", enumAsRef = true) @Nullable
        TagColor color,

        @Schema(
                description = "The number of notes, tasks and payments using the tag",
                example = "4",
                requiredMode = Schema.RequiredMode.REQUIRED)
        long usageCount) {

    static SearchTagResponse from(Tag tag) {
        return new SearchTagResponse(tag.id(), tag.name(), tag.color(), tag.usageCount());
    }
}
