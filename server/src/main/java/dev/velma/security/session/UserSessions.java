package dev.velma.security.session;

import dev.velma.audit.SecurityEvent;
import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import dev.velma.web.CurrentUser;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.session.Session;
import org.springframework.stereotype.Component;

/**
 * Lists and ends the browser sessions of one person. The principal name is the person id, so the
 * Spring Session JDBC index finds the candidates; the real session id never leaves this class.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class UserSessions {

    private static final int OPAQUE_ID_LENGTH = 22;

    private static final String HASH_ALGORITHM = "SHA-256";

    private static final Comparator<SessionView> NEWEST_FIRST =
            Comparator.comparing(SessionView::lastUsedAt).reversed().thenComparing(SessionView::id);

    private final FindByIndexNameSessionRepository<? extends Session> sessions;

    private final SecurityEventRecorder events;

    public List<SessionView> list(CurrentUser user, @Nullable String currentSessionId) {
        List<SessionView> views = new ArrayList<>();
        for (Session session : sessionsOf(user)) {
            views.add(SessionView.of(session, currentSessionId));
        }

        views.sort(NEWEST_FIRST);
        log.debug("Listed {} sessions of person {}", views.size(), user.personId());

        return List.copyOf(views);
    }

    public void revoke(CurrentUser user, String opaqueId, String clientAddress) {
        int ended = deleteWhere(user, session -> opaqueId(session.getId()).equals(opaqueId));
        if (ended == 0) {
            log.debug("Rejected a session revoke of person {}: no such session.", user.personId());
            throw new ApiException(CommonError.NOT_FOUND);
        }

        recordRevocation(user, SecurityEventReason.ONE_SESSION, clientAddress);
        log.info("Ended one session of person {}", user.personId());
    }

    public void revokeOthers(CurrentUser user, @Nullable String currentSessionId, String clientAddress) {
        int ended = deleteWhere(user, session -> !Objects.equals(session.getId(), currentSessionId));
        if (ended > 0) {
            recordRevocation(user, SecurityEventReason.OTHER_SESSIONS, clientAddress);
        }

        log.info("Ended {} other sessions of person {}", ended, user.personId());
    }

    private void recordRevocation(CurrentUser user, SecurityEventReason reason, String clientAddress) {
        SecurityEvent event =
                new SecurityEvent(SecurityEventKind.SESSION_REVOKED, reason, user.personId(), clientAddress);

        events.record(event);
    }

    private int deleteWhere(CurrentUser user, Predicate<Session> predicate) {
        int ended = 0;
        for (Session session : sessionsOf(user)) {
            if (predicate.test(session)) {
                sessions.deleteById(session.getId());
                ended++;
            }
        }

        return ended;
    }

    private List<Session> sessionsOf(CurrentUser user) {
        String personId = user.personId().toString();
        Map<String, ? extends Session> candidates = sessions.findByPrincipalName(personId);

        return List.copyOf(candidates.values());
    }

    /** The opaque identifier of a session id: 22 base64url characters of its SHA-256 digest. */
    public static String opaqueId(String sessionId) {
        try {
            byte[] digest =
                    MessageDigest.getInstance(HASH_ALGORITHM).digest(sessionId.getBytes(StandardCharsets.UTF_8));

            String encoded = Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
            return encoded.substring(0, OPAQUE_ID_LENGTH);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is required", exception);
        }
    }

    /** One session as the caller may see it; {@code id} is an opaque hash, never the session id. */
    public record SessionView(
            String id,
            Instant createdAt,
            Instant lastUsedAt,
            @Nullable String ipAddress,
            @Nullable String userAgent,
            boolean current) {

        static SessionView of(Session session, @Nullable String currentSessionId) {
            String sessionId = session.getId();
            return new SessionView(
                    opaqueId(sessionId),
                    session.getCreationTime(),
                    session.getLastAccessedTime(),
                    SessionMetadata.clientAddress(session),
                    SessionMetadata.userAgent(session),
                    Objects.equals(sessionId, currentSessionId));
        }
    }
}
