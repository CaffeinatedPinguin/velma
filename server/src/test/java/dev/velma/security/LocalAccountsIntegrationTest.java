package dev.velma.security;

import dev.velma.identity.IdentityLink;
import dev.velma.identity.PersonService;
import dev.velma.testsupport.PostgresIntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/** Seed existing credentials without forcing a password change in login-only tests. */
abstract class LocalAccountsIntegrationTest extends PostgresIntegrationTest {

    static final String LOCAL_USERNAME = "local-account";

    static final String LOCAL_PASSWORD = "correct horse battery staple";

    static final String LINKED_USERNAME = "linked-account";

    static final String LINKED_ISSUER = "https://issuer.example.com";

    static final String LINKED_SUBJECT = "linked-subject";

    static final String LANGUAGE_EN_USERNAME = "language-en";

    static final String LANGUAGE_DE_USERNAME = "language-de";

    static final String LANGUAGE_NONE_USERNAME = "language-none";

    private static final String PASSWORD_HASH = new BCryptPasswordEncoder(12).encode(LOCAL_PASSWORD);

    @BeforeEach
    void seedLocalAccounts() {
        PersonService persons = bean(PersonService.class);
        var linked = persons.signIn(new IdentityLink(LINKED_ISSUER, LINKED_SUBJECT), "OIDC Person", null);
        for (String username : usernames()) {
            jdbc().sql("""
                            INSERT INTO local_account
                              (id, username, password_hash, must_change_password, credential_version, created_at, updated_at)
                            VALUES (?, ?, ?, false, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                            """)
                    .param(UUID.randomUUID())
                    .param(username)
                    .param(PASSWORD_HASH)
                    .update();
        }

        UUID linkedPerson = linked.id().value();
        jdbc().sql("UPDATE local_account SET person_id = ? WHERE username = ?")
                .param(linkedPerson)
                .param(LINKED_USERNAME)
                .update();
    }

    @AfterEach
    void removeLocalAccounts() {
        for (String username : usernames()) {
            jdbc().sql("DELETE FROM local_account WHERE username = ?")
                    .param(username)
                    .update();
        }
    }

    private static String[] usernames() {
        return new String[] {
            LOCAL_USERNAME, LINKED_USERNAME, LANGUAGE_EN_USERNAME, LANGUAGE_DE_USERNAME, LANGUAGE_NONE_USERNAME
        };
    }
}
