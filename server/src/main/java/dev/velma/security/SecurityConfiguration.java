package dev.velma.security;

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
import org.springframework.security.config.annotation.web.configurers.HeadersConfigurer;
import org.springframework.security.config.annotation.web.configurers.LogoutConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.logout.HeaderWriterLogoutHandler;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.context.SecurityContextHolderFilter;
import org.springframework.security.web.header.writers.ClearSiteDataHeaderWriter;
import org.springframework.security.web.header.writers.ClearSiteDataHeaderWriter.Directive;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;

/** The three filter chains, the OIDC login, logout and the security headers of every surface. */
@Configuration(proxyBeanMethods = false)
@RequiredArgsConstructor
class SecurityConfiguration {

    private static final String CONTENT_SECURITY_POLICY =
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";

    private static final String PERMISSIONS_POLICY = "camera=(), microphone=(), geolocation=()";

    private static final String ALL_PATHS = "/**";

    private static final String API_TOKEN_PREFIX = "Bearer vl_";

    private static final int API_TOKEN_CHAIN_ORDER = 1;

    private static final int USER_CHAIN_ORDER = 2;

    private static final int DEFAULT_CHAIN_ORDER = 3;

    private final UnauthorizedRequestLog unauthorized;

    private final ForbiddenRequestLog forbidden;

    private final OidcLogin oidcLogin;

    private final LogoutAudit logoutAudit;

    private final SecurityProperties properties;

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
                .headers(SecurityConfiguration::applyHeaders);
        return http.build();
    }

    @Bean
    @Order(USER_CHAIN_ORDER)
    SecurityFilterChain userSecurityFilterChain(
            HttpSecurity http, ObjectProvider<ClientRegistrationRepository> registrations) throws Exception {
        http.securityMatcher(ApiPaths.API_V1_ALL, ApiPaths.OAUTH2_ALL, ApiPaths.LOGIN_ALL, ApiPaths.LOGOUT)
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(HttpMethod.GET, ApiPaths.AUTH_OPTIONS)
                        .permitAll()
                        .requestMatchers(HttpMethod.POST, ApiPaths.AUTH_LOGIN)
                        .permitAll()
                        .requestMatchers(ApiPaths.OAUTH2_ALL, ApiPaths.LOGIN_ALL)
                        .permitAll()
                        .anyRequest()
                        .authenticated())
                .csrf(csrf -> csrf.spa())
                .requestCache(cache -> cache.disable())
                .exceptionHandling(exceptions ->
                        exceptions.authenticationEntryPoint(unauthorized).accessDeniedHandler(forbidden))
                .logout(this::configureLogout)
                .headers(SecurityConfiguration::applyHeaders);
        SessionMaxAgeFilter maxAgeFilter = new SessionMaxAgeFilter(clock, properties.sessionMaxAge());
        http.addFilterBefore(maxAgeFilter, SecurityContextHolderFilter.class);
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
                .requestCache(cache -> cache.disable())
                .exceptionHandling(exceptions ->
                        exceptions.authenticationEntryPoint(unauthorized).accessDeniedHandler(forbidden))
                .headers(SecurityConfiguration::applyHeaders);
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

    private static void applyHeaders(HeadersConfigurer<HttpSecurity> headers) {
        headers.contentSecurityPolicy(csp -> csp.policyDirectives(CONTENT_SECURITY_POLICY));
        headers.referrerPolicy(referrer -> referrer.policy(ReferrerPolicy.NO_REFERRER));
        headers.permissionsPolicyHeader(permissions -> permissions.policy(PERMISSIONS_POLICY));
    }
}
