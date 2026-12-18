package dev.velma.notes.web;

import dev.velma.web.ApiPaths;
import java.net.URI;
import java.util.UUID;
import org.springframework.http.MediaType;

/** The paths, the JSON media type and the created-note location of the note resource. */
final class NotePaths {

    static final String NOTES = ApiPaths.PREFIX + "/notes";

    static final String NOTE = NOTES + "/{id}";

    static final String APPEND = NOTE + "/append";

    static final String NOTE_LIST = NOTE + "/list";

    static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    private NotePaths() {}

    static URI locationOf(UUID id) {
        return URI.create(NOTES + "/" + id);
    }
}
