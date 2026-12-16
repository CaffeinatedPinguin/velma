package dev.velma.security.local;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.identity.LocalAccount;
import dev.velma.identity.PersonRole;
import dev.velma.identity.PersonService;
import dev.velma.testsupport.PostgresIntegrationTest;
import java.util.Objects;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class LocalAdminBootstrapIntegrationTest extends PostgresIntegrationTest {

    @Test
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
        environment.setProperty(
                "VELMA_BOOTSTRAP_ADMIN_PASSWORD", UUID.randomUUID().toString());
        bootstrap.run(arguments);
        persons.bootstrapAdmin("second", account.passwordHash());

        // then
        assertThat(persons.findLocalAccountByUsername("first")).contains(account);
        assertThat(persons.findLocalAccountByUsername("second")).isEmpty();
        assertThat(account.mustChangePassword()).isTrue();
        assertThat(passwords.matches(password, account.passwordHash())).isTrue();
        assertThat(persons.roles(Objects.requireNonNull(account.personId())))
                .containsExactlyInAnyOrder(PersonRole.USER, PersonRole.ADMIN);
    }
}
