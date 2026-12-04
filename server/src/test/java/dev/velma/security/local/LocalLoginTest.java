package dev.velma.security.local;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import dev.velma.identity.IdentityLimits;
import dev.velma.identity.PersonService;
import dev.velma.security.SecurityProperties;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.web.ApiException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class LocalLoginTest {

    private static final String VALID_HASH = new BCryptPasswordEncoder().encode("secret");

    private static final String COST_9_HASH = new BCryptPasswordEncoder(9).encode("secret");

    private static final String HIGHER_COST_HASH = new BCryptPasswordEncoder(11).encode("secret");

    private static final String ADDRESS = "192.0.2.10";

    @Test
    void anUnknownUsernameStillComparesThePasswordWithTheDummyHash() {
        // given
        LocalPassword passwords = mock(LocalPassword.class);
        when(passwords.dummyHash()).thenReturn(VALID_HASH);
        PersonService persons = mock(PersonService.class);
        LocalLogin login = loginWith(passwords, persons);

        // when
        ApiException exception =
                catchThrowableOfType(() -> login.authenticate("missing", "secret", ADDRESS), ApiException.class);

        // then
        assertThat(exception.getErrorCode()).isEqualTo(LocalLoginError.INVALID_CREDENTIALS);
        verify(passwords).matches("secret", VALID_HASH);
        verifyNoInteractions(persons);
    }

    @Test
    void aPasswordOver72Utf8BytesIsRejectedBeforeAnyComparison() {
        // given
        LocalAccount alice = account("alice", VALID_HASH);
        SecurityProperties properties = propertiesOf(alice);
        LocalPassword passwords = spy(new LocalPassword(properties));
        PersonService persons = mock(PersonService.class);
        LocalLogin login = loginWith(passwords, persons);
        String multibyte = "ą".repeat(37);

        // when
        assertThatThrownBy(() -> login.authenticate("alice", multibyte, ADDRESS))
                .isInstanceOf(ApiException.class);

        // then
        verify(passwords, never()).matches(anyString(), anyString());
        verifyNoInteractions(persons);
    }

    @Test
    void aHashBelowTheMinimumCostIsRejected() {
        assertThatThrownBy(() -> new LocalAccount("alice", COST_9_HASH, null, null))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aHashThatIsNotBcryptIsRejected() {
        assertThatThrownBy(() -> new LocalAccount("alice", "not-a-bcrypt-hash", null, null))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void halfOfALinkedIdentityIsRejected() {
        // when
        Throwable issuerOnly = catchThrowableOfType(
                () -> new LocalAccount("alice", VALID_HASH, "https://issuer.example.com", null),
                IllegalArgumentException.class);
        Throwable subjectOnly = catchThrowableOfType(
                () -> new LocalAccount("alice", VALID_HASH, null, "subject"), IllegalArgumentException.class);

        // then
        assertThat(issuerOnly).isInstanceOf(IllegalArgumentException.class);
        assertThat(subjectOnly).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aRepeatedUsernameIsRejected() {
        // given
        LocalAccount account = new LocalAccount("alice", VALID_HASH, null, null);
        List<LocalAccount> accounts = List.of(account, account);

        // when
        Throwable duplicate = catchThrowableOfType(
                () -> new SecurityProperties("preferred_username", Duration.ofHours(12), accounts),
                IllegalArgumentException.class);

        // then
        assertThat(duplicate).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void theDummyHashUsesTheHighestConfiguredCost() {
        // given
        LocalAccount low = account("low", VALID_HASH);
        LocalAccount high = account("high", HIGHER_COST_HASH);

        // when
        LocalPassword passwords = new LocalPassword(propertiesOf(low, high));

        // then
        String dummyHash = passwords.dummyHash();
        assertThat(new BCryptPasswordEncoder(11).upgradeEncoding(dummyHash)).isFalse();
        assertThat(new BCryptPasswordEncoder(12).upgradeEncoding(dummyHash)).isTrue();
    }

    @Test
    void anInvalidHashDoesNotLeakTheConfiguredValue() {
        // given
        String invalidHash = "$2a$10$this-is-not-a-bcrypt-hash";

        // when
        Throwable failure = catchThrowableOfType(
                () -> new LocalAccount("alice", invalidHash, null, null), IllegalArgumentException.class);

        // then
        assertThat(failure).isInstanceOf(IllegalArgumentException.class);
        assertThat(failure).hasNoCause();
        assertThat(failure).hasMessage("The configured password hash is not bcrypt.");
        assertThat(messagesOf(failure)).noneMatch(message -> message.contains(invalidHash));
    }

    @Test
    void aUsernameLongerThanItsColumnIsRejectedAtStartup() {
        // given
        String tooLong = "x".repeat(IdentityLimits.DISPLAY_NAME_MAX_LENGTH + 1);

        // when
        Throwable failure = catchThrowableOfType(
                () -> new LocalAccount(tooLong, VALID_HASH, null, null), IllegalArgumentException.class);

        // then
        assertThat(failure).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aLinkLongerThanItsColumnIsRejectedAtStartup() {
        // given
        String longIssuer = "i".repeat(IdentityLimits.ISSUER_MAX_LENGTH + 1);
        String longSubject = "s".repeat(IdentityLimits.SUBJECT_MAX_LENGTH + 1);

        // when
        Throwable issuerFailure = catchThrowableOfType(
                () -> new LocalAccount("alice", VALID_HASH, longIssuer, "subject"), IllegalArgumentException.class);
        Throwable subjectFailure = catchThrowableOfType(
                () -> new LocalAccount("alice", VALID_HASH, "https://issuer.example.com", longSubject),
                IllegalArgumentException.class);

        // then
        assertThat(issuerFailure).isInstanceOf(IllegalArgumentException.class);
        assertThat(subjectFailure).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void anInvalidHashFailsThePropertyBindingWithoutTheValue() {
        // given
        String invalidHash = "$2a$10$this-is-not-a-bcrypt-hash";

        // when
        new ApplicationContextRunner()
                .withUserConfiguration(PropertyBindingConfiguration.class)
                .withPropertyValues(
                        "velma.security.identity-claim=preferred_username",
                        "velma.security.session-max-age=12h",
                        "velma.security.local-accounts[0].username=alice",
                        "velma.security.local-accounts[0].password-hash=" + invalidHash)
                .run(context -> {
                    // then
                    assertThat(context).hasFailed();
                    Throwable failure = Objects.requireNonNull(context.getStartupFailure());
                    assertThat(messagesOf(failure)).noneMatch(message -> message.contains(invalidHash));
                });
    }

    private static LocalLogin loginWith(LocalPassword passwords, PersonService persons) {
        LocalAccount alice = account("alice", VALID_HASH);
        SecurityProperties properties = propertiesOf(alice);
        return new LocalLogin(properties, persons, mock(SecurityEventRecorder.class), passwords);
    }

    private static LocalAccount account(String username, String passwordHash) {
        return new LocalAccount(username, passwordHash, null, null);
    }

    private static SecurityProperties propertiesOf(LocalAccount... accounts) {
        return new SecurityProperties("preferred_username", Duration.ofHours(12), List.of(accounts));
    }

    private static List<String> messagesOf(Throwable throwable) {
        List<String> messages = new ArrayList<>();
        for (Throwable current = throwable; current != null; current = current.getCause()) {
            String message = current.getMessage();
            messages.add(Objects.toString(message, ""));
        }
        return messages;
    }

    @Configuration(proxyBeanMethods = false)
    @EnableConfigurationProperties(SecurityProperties.class)
    static class PropertyBindingConfiguration {}
}
