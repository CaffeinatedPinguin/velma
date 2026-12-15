package dev.velma.security;

import dev.velma.identity.PersonService;
import dev.velma.security.events.ForbiddenRequestLog;
import dev.velma.security.events.LogoutAudit;
import dev.velma.security.events.UnauthorizedRequestLog;
import dev.velma.security.local.LocalCredentialGuardFilter;
import dev.velma.security.oidc.OidcLogin;
import dev.velma.security.session.SessionMaxAgeFilter;
import dev.velma.web.ApiPaths;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Clock;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.LogoutConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.logout.HeaderWriterLogoutHandler;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.context.SecurityContextHolderFilter;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.header.writers.ClearSiteDataHeaderWriter;
import org.springframework.security.web.header.writers.ClearSiteDataHeaderWriter.Directive;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;

/** The three filter chains, the OIDC login, logout and the security headers of every surface. */
@Configuration(proxyBeanMethods = false)
@RequiredArgsConstructor
class SecurityConfiguration {

    private static final String API_TOKEN_PREFIX = "Bearer vl_";

    private static final String ALL_PATHS = "/**";

    private static final int API_TOKEN_CHAIN_ORDER = 1;

    private static final int USER_CHAIN_ORDER = 2;

    private static final int DEFAULT_CHAIN_ORDER = 3;

    private final UnauthorizedRequestLog unauthorized;

    private final ForbiddenRequestLog forbidden;

    private final OidcLogin oidcLogin;

    private final LogoutAudit logoutAudit;

    private final SecurityProperties properties;

    private final PersonService persons;

    private final Clock clock;

    @Bean
    @Order(API_TOKEN_CHAIN_ORDER)
    SecurityFilterChain apiTokenSecurityFilterChain(HttpSecurity http) throws Exception {
        http.securityMatcher(SecurityConfiguration::isApiTokenRequest)
                .authorizeHttpRequests(authorize -> authorize.anyRequest().denyAll())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .csrf(csrf -> csrf.disable())
                .requestCache(cache -> cache.disable())
                .exceptionHandling(exceptions ->
                        exceptions.authenticationEntryPoint(unauthorized).accessDeniedHandler(forbidden))
                .headers(CspHeaderWriter::apply);
        return http.build();
    }

    @Bean
    @Order(USER_CHAIN_ORDER)
    SecurityFilterChain userSecurityFilterChain(
            HttpSecurity http,
            ObjectProvider<ClientRegistrationRepository> registrations,
            CsrfTokenRepository csrfTokenRepository)
            throws Exception {
        http.securityMatcher(ApiPaths.API_V1_ALL, ApiPaths.OAUTH2_ALL, ApiPaths.LOGIN_ALL, ApiPaths.LOGOUT)
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(HttpMethod.GET, ApiPaths.AUTH_OPTIONS)
                        .permitAll()
                        .requestMatchers(HttpMethod.POST, ApiPaths.AUTH_LOGIN)
                        .permitAll()
                        .requestMatchers(ApiPaths.OAUTH2_ALL, ApiPaths.LOGIN_ALL)
                        .permitAll()
                        .requestMatchers(ApiPaths.ADMIN_ALL)
                        .hasRole("ADMIN")
                        .anyRequest()
                        .authenticated())
                .csrf(csrf -> csrf.spa().csrfTokenRepository(csrfTokenRepository))
                .requestCache(cache -> cache.disable())
                .exceptionHandling(exceptions ->
                        exceptions.authenticationEntryPoint(unauthorized).accessDeniedHandler(forbidden))
                .logout(this::configureLogout)
                .headers(CspHeaderWriter::apply);
        SessionMaxAgeFilter maxAgeFilter = new SessionMaxAgeFilter(clock, properties.sessionMaxAge());
        http.addFilterBefore(maxAgeFilter, SecurityContextHolderFilter.class);
        http.addFilterAfter(
                new LocalCredentialGuardFilter(persons, unauthorized, forbidden), SecurityContextHolderFilter.class);
        oidcLogin.configure(http, registrations);
        return http.build();
    }

    @Bean
    @Order(DEFAULT_CHAIN_ORDER)
    SecurityFilterChain defaultSecurityFilterChain(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(ApiPaths.HEALTHZ)
                        .permitAll()
                        .requestMatchers(HttpMethod.GET, ALL_PATHS)
                        .permitAll()
                        .requestMatchers(HttpMethod.HEAD, ALL_PATHS)
                        .permitAll()
                        .anyRequest()
                        .denyAll())
                // This chain never authenticates, so a CSRF token would only create a session row.
                .csrf(csrf -> csrf.disable())
                .requestCache(cache -> cache.disable())
                .exceptionHandling(exceptions ->
                        exceptions.authenticationEntryPoint(unauthorized).accessDeniedHandler(forbidden))
                .headers(CspHeaderWriter::apply);
        return http.build();
    }

    private void configureLogout(LogoutConfigurer<HttpSecurity> logout) {
        logout.logoutRequestMatcher(PathPatternRequestMatcher.pathPattern(HttpMethod.POST, ApiPaths.LOGOUT))
                .addLogoutHandler(new HeaderWriterLogoutHandler(new ClearSiteDataHeaderWriter(Directive.COOKIES)))
                .addLogoutHandler(logoutAudit)
                .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler());
    }

    private static boolean isApiTokenRequest(HttpServletRequest request) {
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        return authorization != null && authorization.startsWith(API_TOKEN_PREFIX);
    }
}
