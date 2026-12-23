package dev.velma.notes.web;

import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.Iterator;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import tools.jackson.databind.JsonNode;

/**
 * The body of moving a note to a list or the Inbox. The field is required and may be an explicit
 * null, so the controller reads it as a JSON node to tell null from a missing field.
 */
@Schema(name = "NoteListAssignmentRequest")
record NoteListAssignmentRequest(
        @Schema(description = "The target note list; null means the Inbox", requiredMode = Schema.RequiredMode.REQUIRED)
        @Nullable
        UUID listId) {

    private static final String FIELD = "listId";

    private static final String LIST_POINTER = "/listId";

    static NoteListAssignmentRequest parse(@Nullable JsonNode body) {
        JsonNode valid = requireObject(body);
        requireOnlyListId(valid);
        if (!valid.has(FIELD)) {
            throw ApiException.atField(CommonError.VALIDATION_FAILED, LIST_POINTER);
        }

        JsonNode value = valid.get(FIELD);
        return new NoteListAssignmentRequest(parseListId(value));
    }

    private static JsonNode requireObject(@Nullable JsonNode body) {
        if (body == null || !body.isObject()) {
            throw new ApiException(CommonError.INVALID_BODY);
        }

        return body;
    }

    private static void requireOnlyListId(JsonNode body) {
        Iterator<String> names = body.propertyNames().iterator();
        while (names.hasNext()) {
            if (!FIELD.equals(names.next())) {
                throw new ApiException(CommonError.UNKNOWN_FIELD);
            }
        }
    }

    private static @Nullable UUID parseListId(@Nullable JsonNode value) {
        if (value == null || value.isNull()) {
            return null;
        }

        if (!value.isString()) {
            throw ApiException.atField(CommonError.VALIDATION_FAILED, LIST_POINTER);
        }

        try {
            String text = value.asString();
            UUID parsed = UUID.fromString(text);

            return parsed;
        } catch (IllegalArgumentException exception) {
            ApiException failure = ApiException.atField(CommonError.VALIDATION_FAILED, LIST_POINTER);
            failure.initCause(exception);

            throw failure;
        }
    }
}
