package dev.velma.security.login;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.jspecify.annotations.Nullable;

/** Sanitises the post-login target to a relative path of this origin; anything else becomes "/". */
public final class LoginRedirect {

    public static final String SESSION_ATTRIBUTE = "dev.velma.security.login.LoginRedirect.redirectTo";

    private static final String DEFAULT = "/";

    private static final String DOUBLE_SLASH = "//";

    private static final String SCHEME_SEPARATOR = "://";

    private static final char BACKSLASH = '\\';

    private LoginRedirect() {}

    public static String sanitize(@Nullable String target) {
        if (target != null && isSafe(target)) {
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

    private static boolean isSafe(String target) {
        if (target.isEmpty() || !target.startsWith(DEFAULT) || target.contains(DOUBLE_SLASH)) {
            return false;
        }
        boolean scriptFree = target.indexOf(BACKSLASH) < 0 && !target.contains(SCHEME_SEPARATOR);
        return scriptFree && !containsControl(target);
    }

    private static boolean containsControl(String target) {
        return target.chars().anyMatch(Character::isISOControl);
    }
}
