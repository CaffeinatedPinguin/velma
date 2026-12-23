package dev.velma.notes.web;

import dev.velma.notes.NoteMove;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.Iterator;
import java.util.Set;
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
        UUID listId,

        @Schema(description = "The readable title, only when the note leaves an encrypted list") @Nullable
        String title,

        @Schema(description = "The readable content, only when the note leaves an encrypted list") @Nullable
        String content,

        @Schema(description = "The encrypted text, only when the note enters an encrypted list") @Nullable
        String cipherText) {

    private static final String FIELD = "listId";

    private static final String LIST_POINTER = "/listId";

    private static final Set<String> FIELDS = Set.of(FIELD, "title", "content", "cipherText");

    static NoteListAssignmentRequest parse(@Nullable JsonNode body) {
        JsonNode valid = requireObject(body);
        requireKnownFields(valid);
        if (!valid.has(FIELD)) {
            throw ApiException.atField(CommonError.VALIDATION_FAILED, LIST_POINTER);
        }

        JsonNode value = valid.get(FIELD);
        UUID listId = parseListId(value);
        String title = textOf(valid, "title");
        String content = textOf(valid, "content");

        return new NoteListAssignmentRequest(listId, title, content, textOf(valid, "cipherText"));
    }

    private static JsonNode requireObject(@Nullable JsonNode body) {
        if (body == null || !body.isObject()) {
            throw new ApiException(CommonError.INVALID_BODY);
        }

        return body;
    }

    private static void requireKnownFields(JsonNode body) {
        Iterator<String> names = body.propertyNames().iterator();
        while (names.hasNext()) {
            if (!FIELDS.contains(names.next())) {
                throw new ApiException(CommonError.UNKNOWN_FIELD);
            }
        }
    }

    private static @Nullable String textOf(JsonNode body, String field) {
        JsonNode value = body.get(field);
        if (value == null || value.isNull()) {
            return null;
        }

        if (!value.isString()) {
            throw ApiException.atField(CommonError.VALIDATION_FAILED, "/" + field);
        }

        return value.asString();
    }

    NoteMove toMove() {
        return new NoteMove(listId, title, content, cipherText);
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
