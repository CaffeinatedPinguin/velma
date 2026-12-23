package dev.velma.notes;

import dev.velma.web.ApiException;
import java.util.regex.Pattern;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;

/** The limits of the note text, readable or encrypted. */
@Slf4j
final class NoteTextRules {

    private static final String TITLE_POINTER = "/title";

    private static final String CONTENT_POINTER = "/content";

    private static final String TAGS_POINTER = "/tagIds";

    private static final String CIPHER_POINTER = "/cipherText";

    private static final Pattern CIPHER = Pattern.compile(NoteDraft.CIPHER_PATTERN);

    private NoteTextRules() {}

    static NoteDraft requireValid(NoteDraft draft) {
        @Nullable String cipherText = draft.cipherText();
        if (cipherText == null) {
            requireValidContent(draft.content());
        } else {
            requireValidCipher(cipherText, draft);
        }

        requireValidTitle(draft.title());
        int tagCount = draft.tagIds().size();
        requireValidTagCount(tagCount);

        return draft;
    }

    static void requireValidCipher(String cipherText) {
        if (cipherText.length() > NoteDraft.CIPHER_MAX_LENGTH
                || !CIPHER.matcher(cipherText).matches()) {
            throw ApiException.atField(NoteError.NOTE_CIPHER_INVALID, CIPHER_POINTER);
        }
    }

    /** The text of an encrypted note travels only inside the cipher text. */
    private static void requireValidCipher(String cipherText, NoteDraft draft) {
        if (draft.title() != null || !draft.content().isEmpty()) {
            throw new ApiException(NoteError.NOTE_ENCRYPTION_MISMATCH);
        }

        requireValidCipher(cipherText);
    }

    private static void requireValidTitle(@Nullable String title) {
        if (title != null && title.codePointCount(0, title.length()) > NoteDraft.TITLE_MAX_LENGTH) {
            log.debug("Rejected a note draft: the title is longer than {} characters.", NoteDraft.TITLE_MAX_LENGTH);
            throw ApiException.atField(NoteError.NOTE_TITLE_INVALID, TITLE_POINTER);
        }
    }

    private static void requireValidTagCount(int tagCount) {
        if (tagCount > NoteDraft.TAG_MAX_COUNT) {
            log.debug("Rejected a note draft: {} tags exceed the limit of {}.", tagCount, NoteDraft.TAG_MAX_COUNT);
            throw ApiException.atField(NoteError.NOTE_TAGS_INVALID, TAGS_POINTER);
        }
    }

    private static void requireValidContent(String content) {
        int length = content.codePointCount(0, content.length());
        if (content.isBlank() || length > NoteDraft.CONTENT_MAX_LENGTH) {
            log.debug("Rejected the note content: blank is {}, length is {}.", content.isBlank(), length);
            throw ApiException.atField(NoteError.NOTE_CONTENT_INVALID, CONTENT_POINTER);
        }
    }
}
