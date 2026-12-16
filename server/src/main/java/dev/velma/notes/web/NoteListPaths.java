package dev.velma.notes.web;

import dev.velma.web.ApiPaths;
import java.net.URI;
import java.util.UUID;
import org.springframework.http.MediaType;

/** The paths, the JSON media type and the created-list location of the note-list catalog. */
final class NoteListPaths {

    static final String NOTE_LISTS = ApiPaths.PREFIX + "/note-lists";

    static final String NOTE_LIST = NOTE_LISTS + "/{id}";

    static final String POSITION = NOTE_LIST + "/position";

    static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    private NoteListPaths() {}

    static URI locationOf(UUID id) {
        return URI.create(NOTE_LISTS + "/" + id);
    }
}
