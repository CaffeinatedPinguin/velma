package dev.velma.security.local;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.identity.LocalAccount;
import dev.velma.identity.PersonId;
import dev.velma.identity.PersonRole;
import dev.velma.identity.PersonService;
import dev.velma.testsupport.PostgresIntegrationTest;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.transaction.annotation.Transactional;

class LocalAdminBootstrapIntegrationTest extends PostgresIntegrationTest {

    @Test
    void simultaneousStartsWithDifferentLoginsCreateOneAdministrator() throws Exception {
        // given
        PersonService persons = bean(PersonService.class);
        String password = UUID.randomUUID().toString();
        String hash = bean(LocalPassword.class).encode(password);
        CyclicBarrier start = new CyclicBarrier(2);

        // when
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var first = executor.submit(() -> {
                start.await(10, TimeUnit.SECONDS);
                persons.bootstrapAdmin("replica-one", hash);

                return true;
            });

            var second = executor.submit(() -> {
                start.await(10, TimeUnit.SECONDS);
                persons.bootstrapAdmin("replica-two", hash);

                return true;
            });

            first.get(30, TimeUnit.SECONDS);
            second.get(30, TimeUnit.SECONDS);

            // then
            assertThat(persons.listLocalAccounts()).singleElement().satisfies(account -> {
                assertThat(account.username()).isIn("replica-one", "replica-two");
                PersonId personId = Objects.requireNonNull(account.personId());
                assertThat(persons.roles(personId)).contains(PersonRole.ADMIN);
            });
        } finally {
            jdbc().sql("DELETE FROM local_account WHERE username IN ('replica-one', 'replica-two')")
                    .update();
        }
    }

    @Test
    @Transactional
    void createsOnlyTheFirstAdminAndRequiresPasswordChange() {
        // given
        PersonService persons = bean(PersonService.class);
        LocalPassword passwords = bean(LocalPassword.class);
        String password = UUID.randomUUID().toString();
        MockEnvironment environment = new MockEnvironment().withProperty("VELMA_BOOTSTRAP_ADMIN_USERNAME", "first");
        LocalAdminBootstrap bootstrap = new LocalAdminBootstrap(persons, passwords, environment);
        DefaultApplicationArguments arguments = new DefaultApplicationArguments();

        // when
        assertThatThrownBy(() -> bootstrap.run(arguments)).isInstanceOf(IllegalStateException.class);
        environment.setProperty("VELMA_BOOTSTRAP_ADMIN_PASSWORD", password);
        bootstrap.run(arguments);
        LocalAccount account = persons.findLocalAccountByUsername("first").orElseThrow();
        String replacementPassword = UUID.randomUUID().toString();
        environment.setProperty("VELMA_BOOTSTRAP_ADMIN_PASSWORD", replacementPassword);
        bootstrap.run(arguments);
        persons.bootstrapAdmin("second", account.passwordHash());

        // then
        assertThat(persons.findLocalAccountByUsername("first")).contains(account);
        assertThat(persons.findLocalAccountByUsername("second")).isEmpty();
        assertThat(account.mustChangePassword()).isTrue();
        String hash = account.passwordHash();
        assertThat(passwords.matches(password, hash)).isTrue();
        PersonId personId = Objects.requireNonNull(account.personId());
        assertThat(persons.roles(personId)).containsExactlyInAnyOrder(PersonRole.USER, PersonRole.ADMIN);
    }
}
