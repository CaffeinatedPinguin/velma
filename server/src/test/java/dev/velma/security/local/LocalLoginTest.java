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

import dev.velma.identity.PersonService;
import dev.velma.security.SecurityProperties;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.web.ApiException;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class LocalLoginTest {

    private static final String VALID_HASH = new BCryptPasswordEncoder().encode("secret");

    private static final String COST_9_HASH = new BCryptPasswordEncoder(9).encode("secret");

    private static final String ADDRESS = "192.0.2.10";

    @Test
    void anUnknownUsernameStillComparesThePasswordWithTheDummyHash() {
        // given
        LocalPassword passwords = mock(LocalPassword.class);
        PersonService persons = mock(PersonService.class);
        LocalLogin login = loginWith(passwords, persons);

        // when
        ApiException exception =
                catchThrowableOfType(() -> login.authenticate("missing", "secret", ADDRESS), ApiException.class);

        // then
        assertThat(exception.getErrorCode()).isEqualTo(LocalLoginError.INVALID_CREDENTIALS);
        verify(passwords).matches("secret", LocalPassword.DUMMY_HASH);
        verifyNoInteractions(persons);
    }

    @Test
    void aPasswordOver72Utf8BytesIsRejectedBeforeAnyComparison() {
        // given
        LocalPassword passwords = spy(new LocalPassword());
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

    private static LocalLogin loginWith(LocalPassword passwords, PersonService persons) {
        LocalAccount account = new LocalAccount("alice", VALID_HASH, null, null);
        SecurityProperties properties =
                new SecurityProperties("preferred_username", Duration.ofHours(12), List.of(account));
        return new LocalLogin(properties, persons, mock(SecurityEventRecorder.class), passwords);
    }
}
