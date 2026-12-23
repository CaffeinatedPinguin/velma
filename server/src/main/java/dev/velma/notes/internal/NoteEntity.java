package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.notes.NoteDraft;
import dev.velma.persistence.SealableEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.jspecify.annotations.Nullable;

/**
 * One note row. The content is the stored plain text with its original whitespace; the title is
 * absent when blank. The archive moment is a timestamp, so a null value means an active note.
 */
@Getter
@Entity
@Table(name = "note")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class NoteEntity extends SealableEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "title", length = NoteDraft.TITLE_MAX_LENGTH)
    private @Nullable String title;

    @Column(name = "content", nullable = false, length = NoteDraft.CONTENT_MAX_LENGTH)
    private String content;

    @Column(name = "list_id")
    private @Nullable UUID listId;

    @Column(name = "pinned", nullable = false)
    private boolean pinned;

    @Column(name = "archived_at")
    private @Nullable Instant archivedAt;

    NoteEntity(PersonId owner, NoteDraft draft, boolean encrypted) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.title = draft.title();
        this.content = draft.content();
        this.listId = draft.listId();
        seal(encrypted, draft.cipherText());
    }

    /** Replaces the text of the note; the list, flags, tags and append history stay untouched. */
    void apply(NoteDraft draft) {
        this.title = draft.title();
        this.content = draft.content();
        seal(isEncrypted(), draft.cipherText());
    }

    /** Moves the note into a container of the other kind with its text in the new form, in one step. */
    void moveAcross(NoteDraft draft, boolean encrypted) {
        this.title = draft.title();
        this.content = draft.content();
        this.listId = draft.listId();
        seal(encrypted, draft.cipherText());
    }

    @Override
    protected boolean holdsReadableText() {
        return title != null || !content.isEmpty();
    }

    void moveToList(@Nullable UUID targetListId) {
        this.listId = targetListId;
    }

    void pin(boolean value) {
        this.pinned = value;
    }

    void archive(@Nullable Instant moment) {
        this.archivedAt = moment;
    }

    void appendContent(String updatedContent) {
        this.content = updatedContent;
    }

    boolean isArchived() {
        return archivedAt != null;
    }
}
