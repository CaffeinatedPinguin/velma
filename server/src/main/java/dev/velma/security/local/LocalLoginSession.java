package dev.velma.security.local;

import dev.velma.security.session.SessionMetadata;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;

/** Rotates the session and stores the authentication together with the OIDC-style metadata. */
public final class LocalLoginSession {

    private static final SecurityContextRepository SECURITY_CONTEXT = new HttpSessionSecurityContextRepository();

    private LocalLoginSession() {}

    public static void establish(
            Authentication authentication, HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(true);
        if (!session.isNew()) {
            request.changeSessionId();
        }
        SessionMetadata.capture(request);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        SECURITY_CONTEXT.saveContext(context, request, response);
    }
}
