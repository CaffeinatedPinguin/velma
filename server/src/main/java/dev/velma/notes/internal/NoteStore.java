package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.notes.AppendResult;
import dev.velma.notes.Note;
import dev.velma.notes.NoteAppend;
import dev.velma.notes.NoteDraft;
import dev.velma.notes.NoteError;
import dev.velma.notes.NoteFlagChange;
import dev.velma.web.ApiException;
import java.time.Clock;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence steps of one note; each write is its own transaction under the owner lock. */
@Slf4j
@Component
@RequiredArgsConstructor
public class NoteStore {

    private static final String CONTENT_POINTER = "/content";

    private static final String APPEND_SEPARATOR = "\n\n";

    private final NoteRepository notes;

    private final NoteLoader loader;

    private final NoteTagStore noteTags;

    private final NoteAppendRepository appends;

    private final PersonService persons;

    private final Clock clock;

    private final NoteMapper mapper;

    @Transactional
    public Note create(PersonId owner, NoteDraft draft) {
        persons.lock(owner);
        loader.requireList(owner, draft.listId());
        List<UUID> tagIds = draft.tagIds();
        noteTags.requireOwned(owner, tagIds);
        NoteEntity saved = notes.saveAndFlush(new NoteEntity(owner, draft));
        noteTags.replace(owner, saved.getId(), tagIds);

        return NoteMapper.toNote(saved, tagIds);
    }

    /**
     * Changes only the list of the note under the list and note row locks; a repeat with the same
     * list changes nothing. An archived note refuses the move.
     */
    @Transactional
    public Note moveToList(PersonId owner, UUID id, @Nullable UUID listId) {
        persons.lock(owner);
        NoteEntity entity = loader.lockedActive(owner, id);
        loader.requireList(owner, listId);
        if (!Objects.equals(entity.getListId(), listId)) {
            entity.moveToList(listId);
            entity.touch(clock.instant());
            notes.flush();
        } else {
            log.debug("Note {} of person {} is already in the requested list; nothing changes.", id, owner.value());
        }

        List<UUID> tagIds = noteTags.tagIdsOf(owner, id);
        return NoteMapper.toNote(entity, tagIds);
    }

    /**
     * Replaces the editable fields of the note; a missing note or another person's note is not found.
     * The row lock serialises the write with an append or another edit, and an archived note
     * refuses the change.
     */
    @Transactional
    public Note update(PersonId owner, UUID id, NoteDraft draft) {
        persons.lock(owner);
        NoteEntity entity = loader.lockedActive(owner, id);
        List<UUID> tagIds = draft.tagIds();
        noteTags.requireOwned(owner, tagIds);
        entity.apply(draft);
        entity.touch(clock.instant());
        noteTags.replace(owner, id, tagIds);
        notes.flush();

        return NoteMapper.toNote(entity, tagIds);
    }

    @Transactional(readOnly = true)
    public Optional<Note> find(PersonId owner, UUID id) {
        return notes.findByIdAndPersonId(id, owner.value()).map(entity -> {
            UUID noteId = entity.getId();
            List<UUID> tagIds = noteTags.tagIdsOf(owner, noteId);

            return NoteMapper.toNote(entity, tagIds);
        });
    }

    /** Changes exactly one flag; an archived note can still be pinned, restored or read. */
    @Transactional
    public Note changeFlags(PersonId owner, UUID id, NoteFlagChange change) {
        persons.lock(owner);
        NoteEntity entity = loader.locked(owner, id);
        @Nullable Boolean pinned = change.pinned();
        if (pinned != null) {
            entity.pin(pinned);
        } else {
            boolean archived = Boolean.TRUE.equals(change.archived());
            entity.archive(archived ? clock.instant() : null);
        }

        notes.flush();
        List<UUID> tagIds = noteTags.tagIdsOf(owner, id);

        return NoteMapper.toNote(entity, tagIds);
    }

    /**
     * Appends a fragment after an empty line under the row lock of the note, so parallel appends
     * never lose text. A repeated request with the same key and hash returns the original offset
     * without touching the note; the same key with other content is a conflict.
     */
    @Transactional
    public AppendResult append(PersonId owner, UUID id, NoteAppend append) {
        NoteEntity entity = loader.locked(owner, id);
        String hash = append.contentHash();
        UUID requestId = append.requestId();
        Optional<NoteAppendEntity> previous = appends.findByNoteIdAndRequestIdAndPersonId(id, requestId, owner.value());
        if (previous.isPresent()) {
            return repeated(previous.get(), entity, owner, hash);
        }

        loader.requireActive(entity);
        return appended(owner, entity, append, hash);
    }

    @Transactional
    public List<UUID> delete(PersonId owner, UUID id) {
        persons.lock(owner);
        NoteEntity entity = loader.locked(owner, id);
        List<UUID> fileIds = notes.findAttachmentFileIdsByNoteIdAndPersonId(id, owner.value());
        notes.delete(entity);
        notes.flush();

        return fileIds;
    }

    private AppendResult repeated(NoteAppendEntity accepted, NoteEntity entity, PersonId owner, String hash) {
        if (!accepted.getContentHash().equals(hash)) {
            log.debug(
                    "Rejected a repeated append to note {}: the request id was used with other content.",
                    entity.getId());

            throw NoteError.APPEND_REQUEST_CONFLICT.exception();
        }

        Note note = accepted.getResponseSnapshot() == null
                ? currentNote(entity, owner)
                : mapper.readSnapshot(accepted.getResponseSnapshot());

        int start = accepted.getAppendedContentStart();
        log.debug("Repeated append to note {} answered with the original offset {}.", entity.getId(), start);

        return new AppendResult(note, start);
    }

    private AppendResult appended(PersonId owner, NoteEntity entity, NoteAppend append, String hash) {
        UUID id = entity.getId();
        String current = entity.getContent();
        String fragment = append.content();
        String updated = current + APPEND_SEPARATOR + fragment;
        if (codePointCount(updated) > NoteDraft.CONTENT_MAX_LENGTH) {
            log.debug(
                    "Rejected an append to note {}: the result would exceed {} characters.",
                    id,
                    NoteDraft.CONTENT_MAX_LENGTH);

            throw ApiException.atField(NoteError.NOTE_CONTENT_INVALID, CONTENT_POINTER);
        }

        int start = codePointCount(current) + codePointCount(APPEND_SEPARATOR);
        entity.appendContent(updated);
        notes.flush();
        UUID requestId = append.requestId();
        List<UUID> tagIds = noteTags.tagIdsOf(owner, id);
        Note note = NoteMapper.toNote(entity, tagIds);
        NoteAppendRow row = new NoteAppendRow(id, requestId, hash, start, mapper.writeSnapshot(note));
        appends.save(new NoteAppendEntity(owner, row));
        appends.flush();

        return new AppendResult(note, start);
    }

    private Note currentNote(NoteEntity entity, PersonId owner) {
        UUID id = entity.getId();
        List<UUID> tagIds = noteTags.tagIdsOf(owner, id);

        return NoteMapper.toNote(entity, tagIds);
    }

    private static int codePointCount(String value) {
        return value.codePointCount(0, value.length());
    }
}
