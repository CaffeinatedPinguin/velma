package dev.velma.security;

import dev.velma.security.events.ForbiddenRequestLog;
import dev.velma.security.events.RateLimitResponder;
import dev.velma.security.events.UnauthorizedRequestLog;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.servletapi.SecurityContextHolderAwareRequestFilter;

/** The stateless bearer token chain; it never uses session state or CSRF. */
@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(TokenRateLimitProperties.class)
@RequiredArgsConstructor
class ApiTokenChainConfiguration {

    private static final String BEARER_PREFIX = "Bearer ";

    private static final int CHAIN_ORDER = 1;

    private final UnauthorizedRequestLog unauthorized;

    private final ForbiddenRequestLog forbidden;

    private final ApiTokenAuthenticationProvider provider;

    private final ApiTokenAuthorizationManager authorization;

    private final RateLimiter rateLimiter;

    private final RateLimitResponder rateLimitResponder;

    @Bean
    @Order(CHAIN_ORDER)
    SecurityFilterChain apiTokenSecurityFilterChain(HttpSecurity http) throws Exception {
        ApiTokenAuthenticationFilter filter =
                new ApiTokenAuthenticationFilter(provider, rateLimiter, unauthorized, rateLimitResponder);

        http.securityMatcher(ApiTokenChainConfiguration::isApiTokenRequest)
                .authorizeHttpRequests(authorize -> authorize.anyRequest().access(authorization))
                .authenticationProvider(provider)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .csrf(csrf -> csrf.disable())
                .requestCache(cache -> cache.disable())
                .exceptionHandling(exceptions ->
                        exceptions.authenticationEntryPoint(unauthorized).accessDeniedHandler(forbidden))
                .headers(CspHeaderWriter::apply)
                .addFilterBefore(filter, SecurityContextHolderAwareRequestFilter.class);

        return http.build();
    }

    private static boolean isApiTokenRequest(HttpServletRequest request) {
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        return authorization != null && authorization.regionMatches(true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length());
    }
}
