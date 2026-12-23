package dev.velma.security.oidc;

import dev.velma.identity.PersonService;
import dev.velma.security.SecurityProperties;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.security.login.LoginFailureRedirect;
import dev.velma.security.login.LoginSuccessRedirect;
import dev.velma.web.ApiPaths;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestRedirectFilter;
import org.springframework.stereotype.Component;

/** Adds OIDC login to the user chain only when a client registration exists. */
@Component
@RequiredArgsConstructor
public final class OidcLogin {

    private final PersonService persons;

    private final SecurityProperties properties;

    private final SecurityEventRecorder events;

    public void configure(HttpSecurity http, ObjectProvider<ClientRegistrationRepository> registrations)
            throws Exception {
        if (registrations.getIfAvailable() == null) {
            return;
        }

        http.oauth2Login(oauth2 -> oauth2.loginPage(ApiPaths.OIDC_LOGIN_PAGE)
                .successHandler(new LoginSuccessRedirect(events))
                .failureHandler(new LoginFailureRedirect(events))
                .userInfoEndpoint(
                        userInfo -> userInfo.oidcUserService(new PersonOidcUserService(persons, properties))));

        http.addFilterBefore(new RedirectToSessionFilter(), OAuth2AuthorizationRequestRedirectFilter.class);
    }
}
