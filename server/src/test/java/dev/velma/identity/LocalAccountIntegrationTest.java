package dev.velma.identity;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.profile.Language;
import dev.velma.identity.profile.ProfileService;
import dev.velma.testsupport.PostgresIntegrationTest;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

class LocalAccountIntegrationTest extends PostgresIntegrationTest {

    private final List<String> usernames = new ArrayList<>();

    @AfterEach
    void removeLocalAccounts() {
        usernames.forEach(username -> jdbc().sql("delete from local_account where username = :username")
                .param("username", username)
                .update());
    }

    @Test
    void createsFindsListsAndLazilyAttachesPersonWithFirstLoginLanguage() {
        // given
        PersonService persons = bean(PersonService.class);
        String username = "local-" + UUID.randomUUID();
        LocalAccount created = createAccount(persons, username);

        // when
        LocalAccount byName = persons.findLocalAccountByUsername(username).orElseThrow();
        LocalAccount byId = persons.findLocalAccount(created.accountId()).orElseThrow();
        Person person = persons.signInLocalAccount(created.accountId(), Language.PL);

        // then
        assertThat(created.personId()).isNull();
        assertThat(created.mustChangePassword()).isTrue();
        assertThat(byName).isEqualTo(byId);
        LocalAccount linkedAccount =
                persons.findLocalAccount(created.accountId()).orElseThrow();
        Set<PersonRole> personRoles = persons.roles(person.id());
        ProfileService profiles = bean(ProfileService.class);
        Language storedLanguage = profiles.effectiveLanguage(person.id(), null);
        assertThat(linkedAccount.personId()).isEqualTo(person.id());
        assertThat(personRoles).containsExactly(PersonRole.USER);
        assertThat(storedLanguage).isEqualTo(Language.PL);
        assertThat(persons.listLocalAccounts())
                .extracting(LocalAccount::username)
                .contains(username);
        assertThat(persons.hasLocalAccounts()).isTrue();
    }

    @Test
    void passwordUpdateRequiresCurrentCredentialVersionAndAdvancesItOnce() {
        // given
        PersonService persons = bean(PersonService.class);
        LocalAccount account = createAccount(persons, "version-" + UUID.randomUUID());

        // when
        boolean firstUpdate = persons.updateLocalPassword(account.accountId(), account.version(), "{bcrypt}new", false);
        boolean staleUpdate =
                persons.updateLocalPassword(account.accountId(), account.version(), "{bcrypt}stale", false);

        // then
        assertThat(firstUpdate).isTrue();
        assertThat(staleUpdate).isFalse();
        LocalAccount updated = persons.findLocalAccount(account.accountId()).orElseThrow();
        assertThat(updated).satisfies(updatedAccount -> {
            assertThat(updatedAccount.passwordHash()).isEqualTo("{bcrypt}new");
            assertThat(updatedAccount.mustChangePassword()).isFalse();
            assertThat(updatedAccount.version()).isEqualTo(account.version() + 1);
        });
    }

    @Test
    void newLocalAccountDoesNotClaimAnUnlinkedLegacyLocalIdentity() {
        // given
        PersonService persons = bean(PersonService.class);
        String username = "legacy-" + UUID.randomUUID();
        Person legacyPerson = persons.signIn(new IdentityLink("local", username), "Legacy", null);
        LocalAccount account = createAccount(persons, username);

        // when
        Person accountPerson = persons.signInLocalAccount(account.accountId(), null);

        // then
        assertThat(accountPerson.id()).isNotEqualTo(legacyPerson.id());
    }

    private LocalAccount createAccount(PersonService persons, String username) {
        usernames.add(username);
        return persons.createLocalAccount(username, "{bcrypt}hash");
    }
}
