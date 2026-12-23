package dev.velma.security.session;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;
import org.springframework.session.Session;

/** Stores the client address and the truncated user agent of the browser that signed in. */
public final class SessionMetadata {

    static final String CLIENT_ADDRESS = "velma.session.client-address";

    public static final String USER_AGENT = "velma.session.user-agent";

    private static final int MAX_USER_AGENT_LENGTH = 256;

    private SessionMetadata() {}

    public static void capture(HttpServletRequest request) {
        capture(request.getSession(), request);
    }

    static void capture(HttpSession session, HttpServletRequest request) {
        session.setAttribute(CLIENT_ADDRESS, request.getRemoteAddr());
        @Nullable String userAgent = request.getHeader(HttpHeaders.USER_AGENT);
        if (userAgent != null) {
            session.setAttribute(USER_AGENT, truncate(userAgent));
        }
    }

    static @Nullable String clientAddress(Session session) {
        return attribute(session, CLIENT_ADDRESS);
    }

    static @Nullable String userAgent(Session session) {
        return attribute(session, USER_AGENT);
    }

    private static @Nullable String attribute(Session session, String name) {
        Object value = session.getAttribute(name);
        if (value instanceof String text && !text.isEmpty()) {
            return text;
        }

        return null;
    }

    private static String truncate(String userAgent) {
        if (userAgent.length() <= MAX_USER_AGENT_LENGTH) {
            return userAgent;
        }

        return userAgent.substring(0, MAX_USER_AGENT_LENGTH);
    }
}
