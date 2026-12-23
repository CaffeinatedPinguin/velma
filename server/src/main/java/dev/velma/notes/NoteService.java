package dev.velma.notes;

import dev.velma.identity.PersonId;
import dev.velma.notes.internal.NotePageStore;
import dev.velma.notes.internal.NoteSearchStore;
import dev.velma.notes.internal.NoteStore;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;

/** The public note service: one person's continuous plain-text notes and their idempotent appends. */
@Slf4j
@Service
@RequiredArgsConstructor
public class NoteService {

    private static final String TITLE_POINTER = "/title";

    private static final String CONTENT_POINTER = "/content";

    private static final String REQUEST_ID_POINTER = "/requestId";

    private static final String TAGS_POINTER = "/tagIds";

    private final NoteStore store;

    private final NotePageStore pages;

    private final NoteSearchStore searchStore;

    private final NoteDeletionService deletion;

    /** Creates a note in the active state with the title, content and tags of the draft. */
    public Note create(PersonId person, NoteDraft draft) {
        NoteDraft valid = requireValid(draft);
        Note created = store.create(person, valid);
        int tagCount = created.tagIds().size();
        log.info("Created note {} of person {} with {} tags.", created.id(), person.value(), tagCount);

        return created;
    }

    /** One page of the person's notes under the validated filters. */
    public PageResponse<Note> list(PersonId person, NoteFilter filter, PageQuery query) {
        requireValidFilter(filter);
        Page<Note> page = pages.page(person, filter, query);
        log.debug(
                "Listed {} of {} notes of person {} (page {}).",
                page.getNumberOfElements(),
                page.getTotalElements(),
                person.value(),
                page.getNumber());

        return new PageResponse<>(
                page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    /** The active and archived notes matching the text and every tag, across every list. */
    public List<Note> search(PersonId person, String text, List<UUID> tagIds, int limit) {
        return search(person, new NoteSearch(text, tagIds, null, null, limit));
    }

    /** The same search for a caller that carries only the person id. */
    public List<Note> search(UUID person, String text, List<UUID> tagIds, int limit) {
        return search(new PersonId(person), text, tagIds, limit);
    }

    /** The active and archived notes matching the text and every tag inside the list scope. */
    public List<Note> search(PersonId person, NoteSearch search) {
        if (search.listId() != null && Boolean.TRUE.equals(search.inbox())) {
            log.debug("Rejected a note search of person {}: the list and the inbox are both set.", person.value());
            throw new ApiException(NoteError.INVALID_NOTE_FILTER);
        }

        if (search.limit() < 1) {
            log.debug("Skipped a note search of person {}: the limit is {}.", person.value(), search.limit());
            return List.of();
        }

        List<Note> found = searchStore.search(person, search);
        log.debug("Note search of person {} found {} notes (limit {}).", person.value(), found.size(), search.limit());

        return found;
    }

    /** The same scoped search for a caller that carries only the person id. */
    public List<Note> search(UUID person, NoteSearch search) {
        return search(new PersonId(person), search);
    }

    /** The note of the person; empty for a missing or another person's note. */
    public Optional<Note> find(PersonId person, UUID id) {
        return store.find(person, id);
    }

    /** The note of the person or a not-found error. */
    public Note get(PersonId person, UUID id) {
        return find(person, id).orElseThrow(NoteError.NOTE_NOT_FOUND::exception);
    }

    /**
     * Replaces the title, content and tags. An archived note refuses the change; the row lock inside
     * the store decides that under the same lock an append or another edit takes.
     */
    public Note update(PersonId person, UUID id, NoteDraft draft) {
        NoteDraft valid = requireValid(draft);
        Note updated = store.update(person, id, valid);
        int tagCount = updated.tagIds().size();
        log.info("Updated note {} of person {} with {} tags.", updated.id(), person.value(), tagCount);

        return updated;
    }

    /** Moves the note to a list or the Inbox; an archived note refuses the move. */
    public Note moveToList(PersonId person, UUID id, @Nullable UUID listId) {
        Note moved = store.moveToList(person, id, listId);
        log.info("Moved note {} of person {} to list {}.", id, person.value(), listId);

        return moved;
    }

    /** Changes exactly one flag; an archived note can still be pinned, restored, read or deleted. */
    public Note changeFlags(PersonId person, UUID id, @Nullable NoteFlagChange change) {
        if (change == null || !change.isValid()) {
            log.debug(
                    "Rejected a flag change of note {} of person {}: not exactly one flag is set.", id, person.value());

            throw new ApiException(NoteError.NOTE_FLAGS_INVALID);
        }

        Note changed = store.changeFlags(person, id, change);
        log.info("Changed flags of note {} of person {}.", id, person.value());

        return changed;
    }

    /**
     * Appends a fragment after an empty line under the note row lock. A repeated request with the
     * same key and content returns the original offset and changes nothing.
     */
    public AppendResult append(PersonId person, UUID id, @Nullable NoteAppend append) {
        if (append == null) {
            log.debug("Rejected an append to note {} of person {}: no body.", id, person.value());
            throw new ApiException(NoteError.NOTE_CONTENT_INVALID);
        }

        requireValidFragment(append.content());
        if (append.requestId() == null) {
            log.debug("Rejected an append to note {} of person {}: no request id.", id, person.value());
            throw ApiException.atField(CommonError.VALIDATION_FAILED, REQUEST_ID_POINTER);
        }

        AppendResult result = store.append(person, id, append);
        log.info("Appended to note {} of person {} at {}.", id, person.value(), result.appendedContentStart());

        return result;
    }

    /**
     * Removes the note physically; its tag and attachment links go through the database cascade and
     * its attachment metadata is removed in the same transaction, with the stored content cleaned
     * after commit.
     */
    public void delete(PersonId person, UUID id) {
        deletion.delete(person, id);
    }

    private static void requireValidFilter(NoteFilter filter) {
        if (filter.listId() != null && Boolean.TRUE.equals(filter.inbox())) {
            log.debug("Rejected a note filter: the list and the inbox are both set.");
            throw new ApiException(NoteError.INVALID_NOTE_FILTER);
        }
    }

    private static NoteDraft requireValid(NoteDraft draft) {
        requireValidContent(draft.content());
        @Nullable String title = draft.title();
        if (title != null && title.codePointCount(0, title.length()) > NoteDraft.TITLE_MAX_LENGTH) {
            log.debug("Rejected a note draft: the title is longer than {} characters.", NoteDraft.TITLE_MAX_LENGTH);
            throw ApiException.atField(NoteError.NOTE_TITLE_INVALID, TITLE_POINTER);
        }

        int tagCount = draft.tagIds().size();
        if (tagCount > NoteDraft.TAG_MAX_COUNT) {
            log.debug("Rejected a note draft: {} tags exceed the limit of {}.", tagCount, NoteDraft.TAG_MAX_COUNT);
            throw ApiException.atField(NoteError.NOTE_TAGS_INVALID, TAGS_POINTER);
        }

        return draft;
    }

    private static void requireValidContent(String content) {
        int length = content.codePointCount(0, content.length());
        if (content.isBlank() || length > NoteDraft.CONTENT_MAX_LENGTH) {
            log.debug("Rejected the note content: blank is {}, length is {}.", content.isBlank(), length);
            throw ApiException.atField(NoteError.NOTE_CONTENT_INVALID, CONTENT_POINTER);
        }
    }

    private static void requireValidFragment(String fragment) {
        if (fragment.isBlank()) {
            log.debug("Rejected an append fragment: it is blank.");
            throw ApiException.atField(NoteError.NOTE_CONTENT_INVALID, CONTENT_POINTER);
        }
    }
}
