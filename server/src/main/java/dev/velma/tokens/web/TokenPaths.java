package dev.velma.tokens.web;

import dev.velma.web.ApiPaths;
import java.net.URI;
import java.util.UUID;
import org.springframework.http.MediaType;

/** The API token management paths, the JSON media type and the created-token location. */
final class TokenPaths {

    static final String TOKENS = ApiPaths.PREFIX + "/me/tokens";

    static final String TOKEN = TOKENS + "/{id}";

    static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    private TokenPaths() {}

    static URI locationOf(UUID id) {
        return URI.create(TOKENS + "/" + id);
    }
}
