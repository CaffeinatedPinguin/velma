package dev.velma.notes;

import dev.velma.web.ApiException;
import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** The rejections of the note module; every code is part of the public contract. */
@Getter
@RequiredArgsConstructor
public enum NoteError implements ErrorCode {
    NOTE_NOT_FOUND(HttpStatus.NOT_FOUND, "The note was not found."),
    NOTE_ARCHIVED(HttpStatus.CONFLICT, "The note is archived."),
    NOTE_CONTENT_INVALID(HttpStatus.BAD_REQUEST, "The note content is invalid."),
    NOTE_TITLE_INVALID(HttpStatus.BAD_REQUEST, "The note title is invalid."),
    NOTE_TAGS_INVALID(HttpStatus.BAD_REQUEST, "The note has too many tags."),
    NOTE_FLAGS_INVALID(HttpStatus.BAD_REQUEST, "Exactly one note flag must be set."),
    NOTE_LIST_NOT_FOUND(HttpStatus.NOT_FOUND, "The note list was not found."),
    NOTE_LIST_NAME_INVALID(HttpStatus.BAD_REQUEST, "The note list name is invalid."),
    NOTE_LIST_POSITION_INVALID(HttpStatus.BAD_REQUEST, "The target position is invalid."),
    NOTE_LIST_NOT_EMPTY(HttpStatus.CONFLICT, "The note list still contains notes."),
    INVALID_NOTE_FILTER(HttpStatus.BAD_REQUEST, "The note filter is invalid."),
    APPEND_REQUEST_CONFLICT(HttpStatus.CONFLICT, "The append request was already used with different content."),
    NOTE_ENCRYPTION_MISMATCH(HttpStatus.CONFLICT, "The note list and the form of the note text do not match."),
    NOTE_HAS_ATTACHMENTS(HttpStatus.CONFLICT, "A note with attachments cannot be encrypted."),
    NOTE_CIPHER_INVALID(HttpStatus.BAD_REQUEST, "The encrypted note text is invalid."),
    PRIVATE_SESSION_REQUIRED(HttpStatus.FORBIDDEN, "The private session must be unlocked.");

    private final HttpStatus status;

    private final String detail;

    /** The exception the note module throws for this rejection. */
    public ApiException exception() {
        return new ApiException(this);
    }
}
