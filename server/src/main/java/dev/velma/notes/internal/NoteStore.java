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
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/** The persistence steps of one note; each write is its own transaction under the owner lock. */
@Component
@RequiredArgsConstructor
public class NoteStore {

    private static final String HASH_ALGORITHM = "SHA-256";

    private static final String CONTENT_POINTER = "/content";

    private static final String APPEND_SEPARATOR = "\n\n";

    private final NoteRepository notes;

    private final NoteTagStore noteTags;

    private final NoteAppendRepository appends;

    private final PersonService persons;

    private final Clock clock;

    private final ObjectMapper objectMapper;

    @Transactional
    public Note create(PersonId owner, NoteDraft draft) {
        persons.lock(owner);
        List<UUID> tagIds = draft.tagIds();
        noteTags.requireOwned(owner, tagIds);
        NoteEntity saved = notes.saveAndFlush(new NoteEntity(owner, draft));
        noteTags.replace(owner, saved.getId(), tagIds);
        return NoteMapper.toNote(saved, tagIds);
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
        String hash = hashOf(append.content());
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
    public boolean delete(PersonId owner, UUID id) {
        persons.lock(owner);
        Optional<NoteEntity> found = notes.findByIdAndPersonIdForUpdate(id, owner.value());
        if (found.isEmpty()) {
            return false;
        }
        NoteEntity entity = found.get();
        notes.delete(entity);
        notes.flush();
        return true;
    }

    private AppendResult repeated(NoteAppendEntity accepted, NoteEntity entity, PersonId owner, String hash) {
        if (!accepted.getContentHash().equals(hash)) {
            throw NoteError.APPEND_REQUEST_CONFLICT.exception();
        }
        Note note = accepted.getResponseSnapshot() == null
                ? currentNote(entity, owner)
                : readSnapshot(accepted.getResponseSnapshot());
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
        NoteAppendRow row = new NoteAppendRow(id, requestId, hash, start, writeSnapshot(note));
        appends.save(new NoteAppendEntity(owner, row));
        appends.flush();
        return new AppendResult(note, start);
    }

    private Note currentNote(NoteEntity entity, PersonId owner) {
        return NoteMapper.toNote(entity, noteTags.tagIdsOf(owner, entity.getId()));
    }

    private String writeSnapshot(Note note) {
        try {
            return objectMapper.writeValueAsString(note);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Could not store the append response snapshot.", exception);
        }
    }

    private Note readSnapshot(String snapshot) {
        try {
            return objectMapper.readValue(snapshot, Note.class);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Could not read the append response snapshot.", exception);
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

    private static String hashOf(String content) {
        try {
            MessageDigest digest = MessageDigest.getInstance(HASH_ALGORITHM);
            byte[] bytes = content.getBytes(StandardCharsets.UTF_8);
            byte[] hash = digest.digest(bytes);
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("The JDK is missing " + HASH_ALGORITHM + ".", exception);
        }
    }
}
