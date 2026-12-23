package dev.velma.notes.web;

import dev.velma.notes.NoteError;
import dev.velma.notes.NoteFlagChange;
import dev.velma.web.ApiException;
import io.swagger.v3.oas.annotations.media.Schema;
import org.jspecify.annotations.Nullable;
import tools.jackson.databind.JsonNode;

/**
 * The body of a flag change: exactly one of {@code pinned} or {@code archived}. The fields are read
 * as JSON nodes, so an explicit {@code null} stays visible and is rejected instead of looking like a
 * missing field; unknown fields fail in the production Jackson configuration.
 */
record NoteFlagsRequest(@Nullable JsonNode pinned, @Nullable JsonNode archived) {

    /** The single flag of the body, or the module rejection when the body is not exactly one flag. */
    NoteFlagChange toChange() {
        if (pinned != null && archived == null) {
            return new NoteFlagChange(booleanValue(pinned), null);
        }

        if (archived != null && pinned == null) {
            return new NoteFlagChange(null, booleanValue(archived));
        }

        throw new ApiException(NoteError.NOTE_FLAGS_INVALID);
    }

    private static Boolean booleanValue(JsonNode value) {
        if (!value.isBoolean()) {
            throw new ApiException(NoteError.NOTE_FLAGS_INVALID);
        }

        return value.asBoolean();
    }

    /** The pinned variant of the PATCH body as the OpenAPI contract describes it. */
    @Schema(name = "NotePinnedFlagsRequest")
    record Pinned(
            @Schema(description = "true pins the note", requiredMode = Schema.RequiredMode.REQUIRED)
            boolean pinned) {}

    /** The archived variant of the PATCH body as the OpenAPI contract describes it. */
    @Schema(name = "NoteArchivedFlagsRequest")
    record Archived(
            @Schema(description = "true archives the note", requiredMode = Schema.RequiredMode.REQUIRED)
            boolean archived) {}
}
