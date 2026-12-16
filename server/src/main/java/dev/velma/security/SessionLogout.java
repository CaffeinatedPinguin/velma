package dev.velma.security;

import static org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher.pathPattern;

import dev.velma.security.events.LogoutAudit;
import dev.velma.web.ApiPaths;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.LogoutConfigurer;
import org.springframework.security.web.authentication.logout.HeaderWriterLogoutHandler;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.header.writers.ClearSiteDataHeaderWriter;
import org.springframework.security.web.header.writers.ClearSiteDataHeaderWriter.Directive;

final class SessionLogout {
    private SessionLogout() {}

    static void configure(LogoutConfigurer<HttpSecurity> logout, LogoutAudit logoutAudit) {
        logout.logoutRequestMatcher(pathPattern(HttpMethod.POST, ApiPaths.LOGOUT))
                .addLogoutHandler(new HeaderWriterLogoutHandler(new ClearSiteDataHeaderWriter(Directive.COOKIES)))
                .addLogoutHandler(logoutAudit)
                .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler());
    }
}
