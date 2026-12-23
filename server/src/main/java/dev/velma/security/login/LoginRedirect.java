package dev.velma.security.login;

import dev.velma.web.ApplicationRelativeUrl;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.jspecify.annotations.Nullable;

/** Sanitises the post-login target to a relative path of this origin; anything else becomes "/". */
public final class LoginRedirect {

    public static final String SESSION_ATTRIBUTE = "dev.velma.security.login.LoginRedirect.redirectTo";

    private static final String DEFAULT = "/";

    private LoginRedirect() {}

    public static String sanitize(@Nullable String target) {
        if (target != null && ApplicationRelativeUrl.isSafe(target)) {
            return target;
        }

        return DEFAULT;
    }

    static String fromSession(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) {
            return DEFAULT;
        }

        Object stored = session.getAttribute(SESSION_ATTRIBUTE);
        return stored instanceof String target ? sanitize(target) : DEFAULT;
    }
}
