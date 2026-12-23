package dev.velma.tokens;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.identity.LocalAccount;
import dev.velma.identity.LocalSessionCredentials;
import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.security.local.LocalPassword;
import dev.velma.security.local.LocalPersonUser;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.tokens.internal.ApiTokenGenerator;
import dev.velma.tokens.internal.ApiTokenStore;
import dev.velma.tokens.internal.ApiTokenValues;
import dev.velma.web.ApiException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class ApiTokenIssuanceRaceIntegrationTest extends SecurityIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final long WAIT_SECONDS = 30;

    private static final long BLOCKED_MILLIS = 200;

    private static final String TOKENS = "/api/v1/me/tokens";

    private final List<String> usernames = new ArrayList<>();

    @AfterEach
    void removeLocalAccounts() {
        usernames.forEach(username -> jdbc().sql("DELETE FROM local_account WHERE username = ?")
                .param(username)
                .update());
    }

    @Test
    void aLocalSessionCanCreateItsToken() throws Exception {
        // given
        LocalAccount account = permanentAccount("token-local-session-" + UUID.randomUUID());
        PersonId person = Objects.requireNonNull(account.personId());
        LocalPersonUser principal = new LocalPersonUser(
                person.value(), account.accountId(), account.version(), account.mustChangePassword());

        Authentication auth = UsernamePasswordAuthenticationToken.authenticated(
                principal, null, List.of(new SimpleGrantedAuthority("ROLE_USER")));

        String body = MAPPER.writeValueAsString(Map.of("name", "local", "scope", "READ"));
        MockHttpServletRequestBuilder createRequest = post(TOKENS)
                .with(authentication(auth))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult created = perform(createRequest);

        // then
        assertThat(statusOf(created)).isEqualTo(201);
        assertThat(tokenCount(person)).isEqualTo(1L);
    }

    @Test
    void aTemporaryPasswordFlagChangedBeforeIssuanceIsRecheckedInTheTransaction() {
        // given
        LocalAccount account = permanentAccount("token-temp-flag-" + UUID.randomUUID());
        PersonId person = Objects.requireNonNull(account.personId());
        jdbc().sql("UPDATE local_account SET must_change_password = true WHERE id = ?")
                .param(account.accountId())
                .update();

        LocalSessionCredentials session =
                new LocalSessionCredentials(account.accountId(), account.version(), account.mustChangePassword());

        TransactionTemplate transaction = new TransactionTemplate(bean(PlatformTransactionManager.class));

        // when
        assertThatThrownBy(() -> transaction.executeWithoutResult(
                        status -> bean(ApiTokenStore.class).create(person.value(), newValues(), session)))
                .isInstanceOf(ApiException.class);

        // then
        assertThat(tokenCount(person)).isZero();
    }

    @Test
    void aPasswordChangeCommittingBeforeIssuanceRejectsTheStaleSession() throws Exception {
        // given
        LocalAccount account = permanentAccount("token-race-before-" + UUID.randomUUID());
        PersonId person = Objects.requireNonNull(account.personId());
        String newHash = bean(LocalPassword.class).encode("changed permanent password");
        LocalSessionCredentials session =
                new LocalSessionCredentials(account.accountId(), account.version(), account.mustChangePassword());

        ApiTokenValues values = newValues();
        PlatformTransactionManager transactions = bean(PlatformTransactionManager.class);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch passwordUpdated = new CountDownLatch(1);
        CountDownLatch allowPasswordCommit = new CountDownLatch(1);
        CountDownLatch issuanceStarted = new CountDownLatch(1);
        CountDownLatch issuanceFinished = new CountDownLatch(1);

        try {
            Future<Boolean> passwordChange = executor.submit(() -> {
                new TransactionTemplate(transactions).executeWithoutResult(status -> {
                    boolean updated = bean(PersonService.class)
                            .updateLocalPassword(account.accountId(), account.version(), newHash, false);

                    assertThat(updated).isTrue();
                    passwordUpdated.countDown();
                    await(allowPasswordCommit);
                });

                return true;
            });

            assertThat(passwordUpdated.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            Future<Boolean> issuance = executor.submit(() -> {
                issuanceStarted.countDown();
                try {
                    new TransactionTemplate(transactions)
                            .executeWithoutResult(
                                    status -> bean(ApiTokenStore.class).create(person.value(), values, session));

                    return true;
                } catch (ApiException exception) {
                    return false;
                } finally {
                    issuanceFinished.countDown();
                }
            });

            assertThat(issuanceStarted.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();

            // when
            assertThat(issuanceFinished.await(BLOCKED_MILLIS, TimeUnit.MILLISECONDS))
                    .isFalse();

            allowPasswordCommit.countDown();
            assertThat(passwordChange.get(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            assertThat(issuance.get(WAIT_SECONDS, TimeUnit.SECONDS)).isFalse();
        } catch (Exception failure) {
            throw new IllegalStateException(failure);
        } finally {
            allowPasswordCommit.countDown();
            executor.shutdownNow();
        }

        // then
        assertThat(tokenCount(person)).isZero();
    }

    @Test
    void aPasswordChangeCommittingAfterIssuanceRevokesTheNewToken() throws Exception {
        // given
        LocalAccount account = permanentAccount("token-race-after-" + UUID.randomUUID());
        PersonId person = Objects.requireNonNull(account.personId());
        String newHash = bean(LocalPassword.class).encode("changed permanent password");
        LocalSessionCredentials session =
                new LocalSessionCredentials(account.accountId(), account.version(), account.mustChangePassword());

        ApiTokenValues values = newValues();
        PlatformTransactionManager transactions = bean(PlatformTransactionManager.class);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch tokenInserted = new CountDownLatch(1);
        CountDownLatch allowIssueCommit = new CountDownLatch(1);
        CountDownLatch passwordStarted = new CountDownLatch(1);
        CountDownLatch passwordCommitted = new CountDownLatch(1);

        try {
            Future<Boolean> issuance = executor.submit(() -> {
                new TransactionTemplate(transactions).executeWithoutResult(status -> {
                    bean(ApiTokenStore.class).create(person.value(), values, session);
                    tokenInserted.countDown();
                    await(allowIssueCommit);
                });

                return true;
            });

            assertThat(tokenInserted.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            Future<Boolean> passwordChange = executor.submit(() -> {
                new TransactionTemplate(transactions).executeWithoutResult(status -> {
                    passwordStarted.countDown();
                    boolean updated = bean(PersonService.class)
                            .updateLocalPassword(account.accountId(), account.version(), newHash, false);

                    assertThat(updated).isTrue();
                });

                passwordCommitted.countDown();
                return true;
            });

            assertThat(passwordStarted.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();

            // when
            assertThat(passwordCommitted.await(BLOCKED_MILLIS, TimeUnit.MILLISECONDS))
                    .isFalse();

            allowIssueCommit.countDown();
            assertThat(issuance.get(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            assertThat(passwordChange.get(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
        } catch (Exception failure) {
            throw new IllegalStateException(failure);
        } finally {
            allowIssueCommit.countDown();
            executor.shutdownNow();
        }

        // then
        Long active = jdbc().sql("SELECT count(*) FROM api_token WHERE person_id = ? AND revoked_at IS NULL")
                .param(person.value())
                .query(Long.class)
                .single();

        assertThat(active).isZero();
        assertThat(tokenCount(person)).isEqualTo(1L);
    }

    private LocalAccount permanentAccount(String username) {
        usernames.add(username);
        PersonService persons = bean(PersonService.class);
        LocalPassword passwords = bean(LocalPassword.class);
        LocalAccount created = persons.createLocalAccount(username, passwords.encode("initial temporary password"));
        persons.signInLocalAccount(created.accountId(), null);
        boolean updated = persons.updateLocalPassword(
                created.accountId(), created.version(), passwords.encode("initial temporary password"), false);

        assertThat(updated).isTrue();
        return persons.findLocalAccount(created.accountId()).orElseThrow();
    }

    private ApiTokenValues newValues() {
        ApiTokenGenerator.GeneratedToken generated =
                bean(ApiTokenGenerator.class).generate();

        return new ApiTokenValues("race", generated.prefix(), generated.hash(), TokenScope.READ, null);
    }

    private long tokenCount(PersonId person) {
        return jdbc().sql("SELECT count(*) FROM api_token WHERE person_id = ?")
                .param(person.value())
                .query(Long.class)
                .single();
    }

    private static void await(CountDownLatch latch) {
        try {
            if (!latch.await(WAIT_SECONDS, TimeUnit.SECONDS)) {
                throw new IllegalStateException("The test latch was not released.");
            }
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(exception);
        }
    }
}
