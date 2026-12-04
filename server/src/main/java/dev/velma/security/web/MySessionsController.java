package dev.velma.security.web;

import dev.velma.security.session.UserSessions;
import dev.velma.web.ApiPaths;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter for the browser sessions of the caller (ADR 0005). */
@Tag(name = "me")
@RestController
@RequiredArgsConstructor
final class MySessionsController {

    private static final String SESSIONS_PATH = ApiPaths.PREFIX + "/me/sessions";

    private static final String SESSION_PATH = SESSIONS_PATH + "/{id}";

    private static final String ERROR_MEDIA_TYPE = MediaType.APPLICATION_PROBLEM_JSON_VALUE;

    private final UserSessions sessions;

    @ListMySessionsOperation
    @GetMapping(path = SESSIONS_PATH, produces = MediaType.APPLICATION_JSON_VALUE)
    List<SessionResponse> listMySessions(CurrentUser user, HttpSession httpSession) {
        return sessions.list(user, httpSession.getId()).stream()
                .map(SessionResponse::from)
                .toList();
    }

    @RevokeMySessionOperation
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "The session was ended."),
        @ApiResponse(
                responseCode = "404",
                description = "The session was not found.",
                content =
                        @Content(mediaType = ERROR_MEDIA_TYPE, schema = @Schema(implementation = ProblemDetail.class)))
    })
    @DeleteMapping(path = SESSION_PATH)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void revokeMySession(@PathVariable String id, CurrentUser user, HttpServletRequest request) {
        sessions.revoke(user, id, request.getRemoteAddr());
    }

    @RevokeMyOtherSessionsOperation
    @ApiResponse(responseCode = "204", description = "Every other session was ended.")
    @DeleteMapping(path = SESSIONS_PATH)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void revokeMyOtherSessions(CurrentUser user, HttpSession httpSession, HttpServletRequest request) {
        sessions.revokeOthers(user, httpSession.getId(), request.getRemoteAddr());
    }

    record SessionResponse(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
            String id,

            @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
            Instant createdAt,

            @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
            Instant lastUsedAt,

            @Nullable String ipAddress,

            @Nullable String userAgent,

            @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
            boolean current) {

        static SessionResponse from(UserSessions.SessionView view) {
            return new SessionResponse(
                    view.id(), view.createdAt(), view.lastUsedAt(), view.ipAddress(), view.userAgent(), view.current());
        }
    }
}
