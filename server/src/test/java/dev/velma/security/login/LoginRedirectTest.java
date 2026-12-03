package dev.velma.security.login;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class LoginRedirectTest {

    @ParameterizedTest
    @ValueSource(
            strings = {
                "//evil.example",
                "https://evil.example",
                "/\\evil.example",
                "/notes//evil",
                "javascript:alert(1)",
                "",
                "notes"
            })
    void anUnsafeTargetFallsBackToTheRoot(String target) {
        // when
        String sanitized = LoginRedirect.sanitize(target);

        // then
        assertThat(sanitized).isEqualTo("/");
    }

    @Test
    void anInternalPathWithAQueryIsKept() {
        // when
        String sanitized = LoginRedirect.sanitize("/notes?x=1");

        // then
        assertThat(sanitized).isEqualTo("/notes?x=1");
    }
}
