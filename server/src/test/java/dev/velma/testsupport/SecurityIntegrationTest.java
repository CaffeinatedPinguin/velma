package dev.velma.testsupport;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;

import dev.velma.identity.IdentityLink;
import dev.velma.identity.Person;
import dev.velma.identity.PersonService;
import dev.velma.security.oidc.PersonOidcUser;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.OidcUserAuthority;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/** A MockMvc that runs the real filter chains and a helper that logs in as a stored person. */
@AutoConfigureMockMvc
public abstract class SecurityIntegrationTest extends PostgresIntegrationTest {

    public static final String ISSUER = "https://issuer.example.com";

    private MockMvc mockMvc;

    @Autowired
    void setMockMvc(MockMvc mockMvc) {
        this.mockMvc = mockMvc;
    }

    protected MockMvc mockMvc() {
        return Objects.requireNonNull(mockMvc);
    }

    protected MvcResult perform(MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc().perform(request).andReturn();
    }

    protected static int statusOf(MvcResult result) {
        return result.getResponse().getStatus();
    }

    protected static @Nullable String headerOf(MvcResult result, String name) {
        return result.getResponse().getHeader(name);
    }

    protected static String bodyOf(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString(StandardCharsets.UTF_8);
    }

    protected Person person(String subject) {
        return person(subject, "Person " + subject);
    }

    protected Person person(String subject, String displayName) {
        PersonService persons = bean(PersonService.class);
        return persons.signIn(new IdentityLink(ISSUER, subject), displayName, null);
    }

    protected RequestPostProcessor login(Person person) {
        return authentication(authenticationOf(person));
    }

    protected Authentication authenticationOf(Person person) {
        PersonOidcUser principal = principalOf(person);
        return UsernamePasswordAuthenticationToken.authenticated(principal, "n/a", principal.getAuthorities());
    }

    protected MockHttpSession authenticatedSession(Person person) {
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authenticationOf(person));
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);

        return session;
    }

    /** Stores a session of the person in the JDBC repository and returns its cookie header value. */
    protected String authenticatedCookie(Person person) {
        JdbcIndexedSessionRepository repository = bean(JdbcIndexedSessionRepository.class);
        Session session = createSession(repository, person);

        return HttpSessionClient.sessionCookie(session.getId());
    }

    protected <S extends Session> S createSession(SessionRepository<S> repository, Person person) {
        S session = repository.createSession();
        session.setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                new SecurityContextImpl(authenticationOf(person)));

        repository.save(session);
        return session;
    }

    private static PersonOidcUser principalOf(Person person) {
        String subject = person.id().value().toString();
        Map<String, Object> claims = Map.of("sub", subject, "iss", ISSUER);
        OidcIdToken idToken = new OidcIdToken("id-token", Instant.EPOCH, Instant.EPOCH.plusSeconds(3600), claims);
        OidcUserAuthority authority = new OidcUserAuthority(idToken);
        UUID personId = person.id().value();

        return new PersonOidcUser(List.of(authority, new SimpleGrantedAuthority("OIDC_USER")), idToken, personId);
    }
}
