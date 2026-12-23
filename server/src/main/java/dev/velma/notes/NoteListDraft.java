package dev.velma.notes;

/**
 * The input of a note-list create or rename. The constructor is the single place a name becomes
 * its stored form; the service checks the length of that normalized value.
 */
public record NoteListDraft(String name, boolean encrypted) {

    public static final int NAME_MIN_LENGTH = NoteListNames.NAME_MIN_LENGTH;

    public static final int NAME_MAX_LENGTH = NoteListNames.NAME_MAX_LENGTH;

    public NoteListDraft {
        name = NoteListNames.normalize(name);
    }

    /** A rename, or a list that is not encrypted. */
    public NoteListDraft(String name) {
        this(name, false);
    }
}
