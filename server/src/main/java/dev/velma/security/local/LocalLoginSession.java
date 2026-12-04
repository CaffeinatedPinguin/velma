package dev.velma.security.local;

import dev.velma.security.session.SessionMetadata;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;

/** Rotates the session and stores the authentication together with the OIDC-style metadata. */
@Component
@RequiredArgsConstructor
public final class LocalLoginSession {

    private static final SecurityContextRepository SECURITY_CONTEXT = new HttpSessionSecurityContextRepository();

    private final SessionAuthenticationStrategy sessionAuthenticationStrategy;

    public void establish(Authentication authentication, HttpServletRequest request, HttpServletResponse response) {
        sessionAuthenticationStrategy.onAuthentication(authentication, request, response);
        SessionMetadata.capture(request);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        SECURITY_CONTEXT.saveContext(context, request, response);
    }
}
