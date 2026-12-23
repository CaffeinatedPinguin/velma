package dev.velma.notes;

import dev.velma.persistence.SealableEntity;
import dev.velma.tags.TagError;
import dev.velma.web.ApiException;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The input of a note create or replace. The constructor is the single place the title and the tag
 * set get their final form: a blank title is no title and repeated tag ids collapse into one. The
 * content is deliberately not trimmed, because the note stores exactly what came in; the service
 * checks its length and blankness.
 */
public record NoteDraft(
        @Nullable String title,
        String content,
        @Nullable List<UUID> tagIds,
        @Nullable UUID listId,
        @Nullable String cipherText) {

    public static final int TITLE_MAX_LENGTH = 180;

    public static final int CONTENT_MAX_LENGTH = 10_000;

    public static final int TAG_MAX_COUNT = 20;

    public static final int CIPHER_MAX_LENGTH = SealableEntity.CIPHER_MAX_LENGTH;

    /** The format version, then base64 of the IV and the encrypted title and content. */
    public static final String CIPHER_PATTERN = "v1\\.[A-Za-z0-9+/]+={0,2}";

    private static final String TAG_POINTER = "/tags";

    public NoteDraft {
        title = stripToNull(title);
        content = content == null ? "" : content;
        tagIds = distinct(tagIds);
    }

    /** A draft without a list, so the note belongs to the Inbox. */
    public NoteDraft(@Nullable String title, String content, @Nullable List<UUID> tagIds) {
        this(title, content, tagIds, null, null);
    }

    /** A readable draft of a note in one list. */
    public NoteDraft(@Nullable String title, String content, @Nullable List<UUID> tagIds, @Nullable UUID listId) {
        this(title, content, tagIds, listId, null);
    }

    /** The normalized, distinct tag ids, never null even when the request omitted them. */
    @Override
    public List<UUID> tagIds() {
        return Objects.requireNonNull(tagIds);
    }

    private static @Nullable String stripToNull(@Nullable String value) {
        if (value == null) {
            return null;
        }

        String stripped = value.strip();
        return stripped.isEmpty() ? null : stripped;
    }

    private static List<UUID> distinct(@Nullable List<UUID> ids) {
        if (ids == null) {
            return List.of();
        }

        for (UUID id : ids) {
            if (id == null) {
                throw ApiException.atField(TagError.TAG_NOT_FOUND, TAG_POINTER);
            }
        }

        return List.copyOf(new LinkedHashSet<>(ids));
    }
}
