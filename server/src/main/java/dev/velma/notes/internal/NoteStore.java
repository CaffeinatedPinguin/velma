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
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence steps of one note; each write is its own transaction under the owner lock. */
@Component
@RequiredArgsConstructor
public class NoteStore {

    private static final String CONTENT_POINTER = "/content";

    private static final String LIST_POINTER = "/listId";

    private static final String APPEND_SEPARATOR = "\n\n";

    private final NoteRepository notes;

    private final NoteListRepository lists;

    private final NoteTagStore noteTags;

    private final NoteAppendRepository appends;

    private final PersonService persons;

    private final Clock clock;

    private final NoteMapper mapper;

    @Transactional
    public Note create(PersonId owner, NoteDraft draft) {
        persons.lock(owner);
        requireList(owner, draft.listId());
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
    public Optional<Note> moveToList(PersonId owner, UUID id, @Nullable UUID listId) {
        persons.lock(owner);
        Optional<NoteEntity> found = notes.findByIdAndPersonIdForUpdate(id, owner.value());
        if (found.isEmpty()) {
            return Optional.empty();
        }
        NoteEntity entity = found.get();
        requireNotArchived(entity);
        if (listId != null) {
            requireList(owner, listId);
        }
        if (!Objects.equals(entity.getListId(), listId)) {
            entity.moveToList(listId);
            entity.touch(clock.instant());
            notes.flush();
        }
        List<UUID> tagIds = noteTags.tagIdsOf(owner, id);
        return Optional.of(NoteMapper.toNote(entity, tagIds));
    }

    /**
     * Replaces the editable fields of the note; empty when the note is missing or belongs to another
     * person. The row lock serialises the write with an append or another edit, and an archived note
     * refuses the change.
     */
    @Transactional
    public Optional<Note> update(PersonId owner, UUID id, NoteDraft draft) {
        persons.lock(owner);
        Optional<NoteEntity> found = notes.findByIdAndPersonIdForUpdate(id, owner.value());
        if (found.isEmpty()) {
            return Optional.empty();
        }
        NoteEntity entity = found.get();
        requireNotArchived(entity);
        List<UUID> tagIds = draft.tagIds();
        noteTags.requireOwned(owner, tagIds);
        entity.apply(draft);
        entity.touch(clock.instant());
        noteTags.replace(owner, id, tagIds);
        notes.flush();
        Note note = NoteMapper.toNote(entity, tagIds);
        return Optional.of(note);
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
    public Optional<Note> changeFlags(PersonId owner, UUID id, NoteFlagChange change) {
        persons.lock(owner);
        return notes.findByIdAndPersonIdForUpdate(id, owner.value()).map(entity -> {
            @Nullable Boolean pinned = change.pinned();
            if (pinned != null) {
                entity.pin(pinned);
            } else {
                boolean archived = Boolean.TRUE.equals(change.archived());
                @Nullable Instant moment = archived ? clock.instant() : null;
                entity.archive(moment);
            }
            notes.flush();
            List<UUID> tagIds = noteTags.tagIdsOf(owner, id);
            return NoteMapper.toNote(entity, tagIds);
        });
    }

    /**
     * Appends a fragment after an empty line under the row lock of the note, so parallel appends
     * never lose text. A repeated request with the same key and hash returns the original offset
     * without touching the note; the same key with other content is a conflict.
     */
    @Transactional
    public Optional<AppendResult> append(PersonId owner, UUID id, NoteAppend append) {
        Optional<NoteEntity> found = notes.findByIdAndPersonIdForUpdate(id, owner.value());
        if (found.isEmpty()) {
            return Optional.empty();
        }
        NoteEntity entity = found.get();
        String hash = append.contentHash();
        UUID requestId = append.requestId();
        Optional<NoteAppendEntity> previous = appends.findByNoteIdAndRequestIdAndPersonId(id, requestId, owner.value());
        AppendResult result;
        if (previous.isPresent()) {
            result = repeated(previous.get(), entity, owner, hash);
        } else {
            requireNotArchived(entity);
            result = appended(owner, entity, append, hash);
        }
        return Optional.of(result);
    }

    @Transactional
    public Optional<List<UUID>> delete(PersonId owner, UUID id) {
        persons.lock(owner);
        Optional<NoteEntity> found = notes.findByIdAndPersonIdForUpdate(id, owner.value());
        if (found.isEmpty()) {
            return Optional.empty();
        }
        NoteEntity entity = found.get();
        List<UUID> fileIds = notes.findAttachmentFileIdsByNoteIdAndPersonId(id, owner.value());
        notes.delete(entity);
        notes.flush();
        return Optional.of(fileIds);
    }

    private AppendResult repeated(NoteAppendEntity accepted, NoteEntity entity, PersonId owner, String hash) {
        if (!accepted.getContentHash().equals(hash)) {
            throw NoteError.APPEND_REQUEST_CONFLICT.exception();
        }
        Note note = accepted.getResponseSnapshot() == null
                ? currentNote(entity, owner)
                : mapper.readSnapshot(accepted.getResponseSnapshot());
        int start = accepted.getAppendedContentStart();
        return new AppendResult(note, start);
    }

    private AppendResult appended(PersonId owner, NoteEntity entity, NoteAppend append, String hash) {
        UUID id = entity.getId();
        String current = entity.getContent();
        String fragment = append.content();
        String updated = current + APPEND_SEPARATOR + fragment;
        if (codePointCount(updated) > NoteDraft.CONTENT_MAX_LENGTH) {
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

    private void requireList(PersonId owner, @Nullable UUID listId) {
        if (listId == null) {
            return;
        }
        if (lists.findByIdAndPersonIdForUpdate(listId, owner.value()).isEmpty()) {
            throw ApiException.atField(NoteError.NOTE_LIST_NOT_FOUND, LIST_POINTER);
        }
    }

    private static void requireNotArchived(NoteEntity entity) {
        if (entity.isArchived()) {
            throw NoteError.NOTE_ARCHIVED.exception();
        }
    }

    private static int codePointCount(String value) {
        return value.codePointCount(0, value.length());
    }
}
