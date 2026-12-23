package dev.velma.payments.web;

import dev.velma.tags.Tag;
import dev.velma.tags.TagColor;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** A tag of a service with what a label shows. */
record ServiceTagBody(
        @Schema(description = "The tag id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(description = "The tag name", requiredMode = Schema.RequiredMode.REQUIRED)
        String name,

        @Schema(description = "The palette token of the color; null for no color", enumAsRef = true) @Nullable
        TagColor color) {

    static ServiceTagBody from(Tag tag) {
        return new ServiceTagBody(tag.id(), tag.name(), tag.color());
    }
}
