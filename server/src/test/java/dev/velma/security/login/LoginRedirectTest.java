package dev.velma.security.login;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class LoginRedirectTest {

    @Test
    void anUnsafeTargetFallsBackToTheRoot() {
        // when
        String sanitized = LoginRedirect.sanitize("//evil.example");

        // then
        assertThat(sanitized).isEqualTo("/");
    }
}
