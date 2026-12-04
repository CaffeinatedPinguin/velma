package dev.velma.tags.web;

import dev.velma.web.ApiPaths;
import java.net.URI;
import java.util.UUID;
import org.springframework.http.MediaType;

/** The paths, the JSON media type and the created-tag location of the tag catalog. */
final class TagWebPaths {

    static final String TAGS = ApiPaths.PREFIX + "/tags";

    static final String TAG = TAGS + "/{id}";

    static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    private TagWebPaths() {}

    static URI locationOf(UUID id) {
        return URI.create(TAGS + "/" + id);
    }
}
