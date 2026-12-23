package dev.velma.notes;

import dev.velma.identity.PersonId;
import dev.velma.notes.internal.NoteListStore;
import dev.velma.web.ApiException;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;

/** The public note-list catalog of one person; the Inbox is virtual and never stored here. */
@Slf4j
@Service
@RequiredArgsConstructor
public class NoteListService {

    private static final String NAME_POINTER = "/name";

    private static final String POSITION_POINTER = "/targetPosition";

    private static final int FIRST_POSITION = 1;

    private final NoteListStore store;

    /** One page of the person's note lists ordered by position. A plain read logs nothing. */
    public PageResponse<NoteList> list(PersonId person, PageQuery query) {
        Page<NoteList> page = store.page(person, query);
        return new PageResponse<>(
                page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    /** The list of the person; empty for a missing or another person's list. */
    public Optional<NoteList> find(PersonId person, UUID id) {
        return store.find(person, id);
    }

    /** The list of the person or a not-found error. */
    public NoteList get(PersonId person, UUID id) {
        return find(person, id).orElseThrow(NoteError.NOTE_LIST_NOT_FOUND::exception);
    }

    /** Creates a list at the end of the person's catalog. */
    public NoteList create(PersonId person, NoteListDraft draft) {
        NoteList created = store.create(person, requireValid(draft));
        log.info("Created note list {} of person {}.", created.id(), person.value());

        return created;
    }

    /** Renames a list; the id and the position stay the same. */
    public NoteList rename(PersonId person, UUID id, NoteListDraft draft) {
        NoteList renamed = store.rename(person, id, requireValid(draft)).orElseThrow(() -> {
            log.info("Rejected a note-list rename: list {} of person {} does not exist.", id, person.value());
            return NoteError.NOTE_LIST_NOT_FOUND.exception();
        });

        log.info("Renamed note list {} of person {}.", id, person.value());
        return renamed;
    }

    /** Removes an empty list and closes the gap, so the positions stay dense. */
    public void delete(PersonId person, UUID id) {
        if (!store.delete(person, id)) {
            log.info("Rejected a note-list delete: list {} of person {} does not exist.", id, person.value());
            throw NoteError.NOTE_LIST_NOT_FOUND.exception();
        }

        log.info("Deleted note list {} of person {}.", id, person.value());
    }

    /**
     * Moves the list to a 1-based target position. A target above the catalog size is clamped to
     * the last position; a target below one is rejected. The result is the whole ordered catalog.
     */
    public List<NoteList> move(PersonId person, UUID id, int targetPosition) {
        if (targetPosition < FIRST_POSITION) {
            log.info(
                    "Rejected a note-list move: list {} of person {} has target position {}.",
                    id,
                    person.value(),
                    targetPosition);

            throw ApiException.atField(NoteError.NOTE_LIST_POSITION_INVALID, POSITION_POINTER);
        }

        return store.move(person, id, targetPosition);
    }

    private static NoteListDraft requireValid(NoteListDraft draft) {
        if (!NoteListNames.isValid(draft.name())) {
            throw ApiException.atField(NoteError.NOTE_LIST_NAME_INVALID, NAME_POINTER);
        }

        return draft;
    }
}
