package dev.velma.tokens.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import dev.velma.tokens.ApiTokenService;
import dev.velma.tokens.CreatedApiToken;
import dev.velma.tokens.TokenScope;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

class ApiTokenUsageRaceIntegrationTest extends SecurityIntegrationTest {

    private static final String NOTES = "/api/v1/notes";

    @Test
    void aConcurrentRevocationIsNotOverwrittenByTheUsageWrite() throws Exception {
        // given
        Person person = person("token-usage-race-" + UUID.randomUUID());
        PersonId owner = person.id();
        CreatedApiToken created = bean(ApiTokenService.class).create(owner, "race", TokenScope.READ, null);
        UUID tokenId = created.apiToken().id();
        String rawToken = created.token();
        String hash = ApiTokenGenerator.hash(rawToken);
        Instant base = Instant.parse("2026-05-01T12:00:00Z");
        TestClock clock = bean(TestClock.class);
        clock.pinAt(base);
        try {
            PlatformTransactionManager transactions = bean(PlatformTransactionManager.class);
            TransactionTemplate verification = new TransactionTemplate(transactions);
            TransactionTemplate revocation = new TransactionTemplate(transactions);
            revocation.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);

            // when
            verification.executeWithoutResult(status -> {
                ApiTokenRepository repository = bean(ApiTokenRepository.class);
                ApiTokenEntity stale = repository.findByTokenHash(hash).orElseThrow();
                assertThat(stale.getRevokedAt()).isNull();
                revocation.executeWithoutResult(
                        revoked -> bean(ApiTokenStore.class).revoke(owner, tokenId, base));

                ApiTokenStore.VerificationResult verificationResult =
                        bean(ApiTokenStore.class).verify(hash, base);

                assertThat(verificationResult.verified()).isPresent();
            });

            // then
            Instant revokedAt = jdbc().sql("SELECT revoked_at FROM api_token WHERE id = ?")
                    .param(tokenId)
                    .query(Instant.class)
                    .single();

            assertThat(revokedAt).isEqualTo(base);
            MockHttpServletRequestBuilder next = get(NOTES).header(HttpHeaders.AUTHORIZATION, "Bearer " + rawToken);
            MvcResult rejected = perform(next);
            assertThat(statusOf(rejected)).isEqualTo(401);
        } finally {
            clock.clearPin();
        }
    }
}
