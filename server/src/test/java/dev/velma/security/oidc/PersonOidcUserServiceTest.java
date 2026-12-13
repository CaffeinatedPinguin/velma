package dev.velma.security.oidc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;

import dev.velma.identity.IdentityLimits;
import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.security.SecurityProperties;
import dev.velma.testsupport.PostgresIntegrationTest;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUserAuthority;

/** The claim length rules of the OIDC login, checked against the real person store. */
class PersonOidcUserServiceTest extends PostgresIntegrationTest {

    private static final String ISSUER = "https://issuer.example.com";

    private static final String CLAIM_ERROR = "missing_identity_claim";

    private static final String TOKEN_VALUE = "id-token";

    private static final long TOKEN_LIFETIME_SECONDS = 3600;

    @Test
    void anIdentityLongerThanTheSubjectColumnIsRejectedBeforeThePersonIsCreated() {
        // given
        String identity = "x".repeat(IdentityLimits.SUBJECT_MAX_LENGTH) + UUID.randomUUID();
        PersonOidcUserService service = serviceWith(claims(ISSUER, identity, "Name"));

        // when
        OAuth2AuthenticationException failure = failureOf(service);

        // then
        String code = failure.getError().getErrorCode();
        assertThat(code).isEqualTo(CLAIM_ERROR);
        assertThat(countIdentity(identity)).isZero();
    }

    @Test
    void anIssuerLongerThanTheIssuerColumnIsRejectedBeforeThePersonIsCreated() {
        // given
        String identity = "person-" + UUID.randomUUID();
        String issuer = ISSUER + "/" + "x".repeat(IdentityLimits.ISSUER_MAX_LENGTH);
        PersonOidcUserService service = serviceWith(claims(issuer, identity, "Name"));

        // when
        OAuth2AuthenticationException failure = failureOf(service);

        // then
        String code = failure.getError().getErrorCode();
        assertThat(code).isEqualTo(CLAIM_ERROR);
        assertThat(countIdentity(identity)).isZero();
    }

    @Test
    void theDefaultIdentityIsTheSubjectEvenWhenThePreferredUsernameDiffers() {
        // given: the production default (application.yml) is used, not a claim name from the test
        String subject = "subject-" + UUID.randomUUID();
        String preferredUsername = "person-" + UUID.randomUUID();
        Map<String, Object> claims = Map.of(
                "sub", subject,
                "iss", ISSUER,
                "preferred_username", preferredUsername,
                "name", "Name");
        PersonOidcUserService service = serviceWith(claims);

        // when
        service.loadUser(request());

        // then
        assertThat(countIdentity(subject)).isOne();
        assertThat(countIdentity(preferredUsername)).isZero();
    }

    @Test
    void aDisplayNameLongerThanTheColumnFallsBackToTheIdentity() {
        // given
        String identity = "person-" + UUID.randomUUID();
        String longName = "n".repeat(IdentityLimits.DISPLAY_NAME_MAX_LENGTH + 1);
        PersonOidcUserService service = serviceWith(claims(ISSUER, identity, longName));

        // when
        OidcUser loaded = service.loadUser(request());
        Person stored = personOf(loaded);

        // then
        assertThat(stored.displayName()).isEqualTo(identity);
    }

    private PersonOidcUserService serviceWith(Map<String, Object> claims) {
        OidcUser user = oidcUser(claims);
        OidcUserService delegate = new OidcUserService() {
            @Override
            public OidcUser loadUser(OidcUserRequest userRequest) {
                return user;
            }
        };
        return new PersonOidcUserService(delegate, bean(PersonService.class), bean(SecurityProperties.class));
    }

    private Map<String, Object> claims(String issuer, String identity, String name) {
        String identityClaim = bean(SecurityProperties.class).identityClaim();
        Map<String, Object> claims = new HashMap<>(Map.of("sub", "subject", "iss", issuer, "name", name));
        // The configured claim replaces the decoy value; with "sub" the identity is the subject.
        claims.put(identityClaim, identity);
        return claims;
    }

    private static OidcUser oidcUser(Map<String, Object> claims) {
        Instant issuedAt = Instant.EPOCH;
        OidcIdToken idToken =
                new OidcIdToken(TOKEN_VALUE, issuedAt, issuedAt.plusSeconds(TOKEN_LIFETIME_SECONDS), claims);
        OidcUserAuthority authority = new OidcUserAuthority(idToken);
        return new DefaultOidcUser(List.of(authority), idToken);
    }

    private static OidcUserRequest request() {
        return mock(OidcUserRequest.class);
    }

    private static OAuth2AuthenticationException failureOf(PersonOidcUserService service) {
        OidcUserRequest request = request();
        return assertThrows(OAuth2AuthenticationException.class, () -> service.loadUser(request));
    }

    private Person personOf(OidcUser loaded) {
        String name = loaded.getName();
        PersonId id = new PersonId(UUID.fromString(name));
        return bean(PersonService.class).find(id).orElseThrow();
    }

    private long countIdentity(String identity) {
        return jdbc().sql("SELECT count(*) FROM person_identity WHERE subject = ?")
                .param(identity)
                .query(Long.class)
                .single();
    }
}
