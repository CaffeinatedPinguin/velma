package dev.velma.security;

import dev.velma.testsupport.SecurityIntegrationTest;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** Integration tests that need configured local accounts; the shared test context has none. */
abstract class LocalAccountsIntegrationTest extends SecurityIntegrationTest {

    static final String LOCAL_USERNAME = "local-account";

    static final String LOCAL_PASSWORD = "correct horse battery staple";

    static final String LINKED_USERNAME = "linked-account";

    static final String LINKED_ISSUER = "https://issuer.example.com";

    static final String LINKED_SUBJECT = "linked-subject";

    private static final String PASSWORD_HASH = new BCryptPasswordEncoder().encode(LOCAL_PASSWORD);

    @DynamicPropertySource
    static void localAccounts(DynamicPropertyRegistry registry) {
        registry.add("velma.security.local-accounts[0].username", () -> LOCAL_USERNAME);
        registry.add("velma.security.local-accounts[0].password-hash", () -> PASSWORD_HASH);
        registry.add("velma.security.local-accounts[1].username", () -> LINKED_USERNAME);
        registry.add("velma.security.local-accounts[1].password-hash", () -> PASSWORD_HASH);
        registry.add("velma.security.local-accounts[1].linked-issuer", () -> LINKED_ISSUER);
        registry.add("velma.security.local-accounts[1].linked-subject", () -> LINKED_SUBJECT);
    }
}
