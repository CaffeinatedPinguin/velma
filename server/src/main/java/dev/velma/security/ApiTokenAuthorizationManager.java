package dev.velma.security;

import dev.velma.tokens.TokenScope;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.function.Supplier;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpMethod;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.authorization.AuthorizationResult;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.stereotype.Component;

/** Denies every operation not explicitly listed for READ or WRITE API tokens (ADR 0005). */
@Slf4j
@Component
final class ApiTokenAuthorizationManager implements AuthorizationManager<RequestAuthorizationContext> {

    private static final List<RequestMatcher> READ_OPERATIONS = List.of(
            get("/api/v1/notes"),
            get("/api/v1/notes/{id}"),
            get("/api/v1/note-lists"),
            get("/api/v1/note-lists/{id}"),
            get("/api/v1/tasks"),
            get("/api/v1/tasks/{id}"),
            get("/api/v1/tasks/occurrences"),
            get("/api/v1/task-lists"),
            get("/api/v1/task-lists/{id}"),
            get("/api/v1/task-lists/{listId}/kanban-columns"),
            get("/api/v1/tags"),
            get("/api/v1/tags/{id}"),
            get("/api/v1/notification-settings"),
            get("/api/v1/files/{fileId}"),
            get("/api/v1/profile/language"),
            get("/api/v1/profile/timezone"));

    private static final List<RequestMatcher> WRITE_OPERATIONS = List.of(
            write(HttpMethod.POST, "/api/v1/notes"),
            write(HttpMethod.PUT, "/api/v1/notes/{id}"),
            write(HttpMethod.DELETE, "/api/v1/notes/{id}"),
            write(HttpMethod.PATCH, "/api/v1/notes/{id}"),
            write(HttpMethod.POST, "/api/v1/notes/{id}/append"),
            write(HttpMethod.PUT, "/api/v1/notes/{id}/list"),
            write(HttpMethod.POST, "/api/v1/note-lists"),
            write(HttpMethod.PUT, "/api/v1/note-lists/{id}"),
            write(HttpMethod.DELETE, "/api/v1/note-lists/{id}"),
            write(HttpMethod.PUT, "/api/v1/note-lists/{id}/position"),
            write(HttpMethod.POST, "/api/v1/tasks"),
            write(HttpMethod.PUT, "/api/v1/tasks/{id}"),
            write(HttpMethod.DELETE, "/api/v1/tasks/{id}"),
            write(HttpMethod.PUT, "/api/v1/tasks/{id}/position"),
            write(HttpMethod.PUT, "/api/v1/tasks/day-order"),
            write(HttpMethod.PUT, "/api/v1/tasks/{id}/kanban-card"),
            write(HttpMethod.PUT, "/api/v1/tasks/{id}/occurrences/{date}/status"),
            write(HttpMethod.DELETE, "/api/v1/tasks/{id}/occurrences/{date}/status"),
            write(HttpMethod.POST, "/api/v1/tasks/{id}/complete"),
            write(HttpMethod.POST, "/api/v1/tasks/{id}/reopen"),
            write(HttpMethod.POST, "/api/v1/tasks/{id}/archive"),
            write(HttpMethod.POST, "/api/v1/tasks/{id}/restore"),
            write(HttpMethod.POST, "/api/v1/task-lists"),
            write(HttpMethod.PUT, "/api/v1/task-lists/{id}"),
            write(HttpMethod.PATCH, "/api/v1/task-lists/{id}"),
            write(HttpMethod.DELETE, "/api/v1/task-lists/{id}"),
            write(HttpMethod.PUT, "/api/v1/task-lists/{id}/position"),
            write(HttpMethod.POST, "/api/v1/task-lists/{listId}/kanban-columns"),
            write(HttpMethod.PUT, "/api/v1/task-lists/{listId}/kanban-columns/{columnId}"),
            write(HttpMethod.DELETE, "/api/v1/task-lists/{listId}/kanban-columns/{columnId}"),
            write(HttpMethod.PUT, "/api/v1/task-lists/{listId}/kanban-columns/{columnId}/position"),
            write(HttpMethod.POST, "/api/v1/tags"),
            write(HttpMethod.PUT, "/api/v1/tags/{id}"),
            write(HttpMethod.DELETE, "/api/v1/tags/{id}"),
            write(HttpMethod.PUT, "/api/v1/notification-settings/pushover"),
            write(HttpMethod.DELETE, "/api/v1/notification-settings/pushover"),
            write(HttpMethod.POST, "/api/v1/notification-settings/pushover/test"),
            write(HttpMethod.PUT, "/api/v1/profile/language"),
            write(HttpMethod.DELETE, "/api/v1/profile/language"),
            write(HttpMethod.PUT, "/api/v1/profile/timezone"),
            write(HttpMethod.DELETE, "/api/v1/profile/timezone"));

    @Override
    public AuthorizationResult authorize(
            Supplier<? extends @Nullable Authentication> authenticationSupplier, RequestAuthorizationContext context) {
        Authentication authentication = authenticationSupplier.get();
        @Nullable ApiTokenPrincipal principal = principalOf(authentication);
        HttpServletRequest request = context.getRequest();
        boolean allowed = principal != null && isAllowed(principal.scope(), request);
        if (principal != null && !allowed) {
            log.debug(
                    "API token {} with scope {} may not call {}.",
                    principal.tokenId(),
                    principal.scope(),
                    request.getMethod());
        }

        return new AuthorizationDecision(allowed);
    }

    private static @Nullable ApiTokenPrincipal principalOf(@Nullable Authentication authentication) {
        @Nullable ApiTokenPrincipal result = null;
        if (authentication != null
                && authentication.isAuthenticated()
                && authentication.getPrincipal() instanceof ApiTokenPrincipal principal) {
            result = principal;
        }

        return result;
    }

    private static boolean isAllowed(@Nullable TokenScope scope, HttpServletRequest request) {
        boolean readable = scope == TokenScope.READ || scope == TokenScope.WRITE;
        boolean readMatched = READ_OPERATIONS.stream().anyMatch(matcher -> matcher.matches(request));
        boolean writeMatched =
                scope == TokenScope.WRITE && WRITE_OPERATIONS.stream().anyMatch(matcher -> matcher.matches(request));

        return (readable && readMatched) || writeMatched;
    }

    private static RequestMatcher get(String pattern) {
        return PathPatternRequestMatcher.pathPattern(HttpMethod.GET, pattern);
    }

    private static RequestMatcher write(HttpMethod method, String pattern) {
        return PathPatternRequestMatcher.pathPattern(method, pattern);
    }
}
