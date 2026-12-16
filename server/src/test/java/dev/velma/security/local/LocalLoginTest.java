package dev.velma.security.local;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import dev.velma.identity.PersonService;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.web.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class LocalLoginTest {

    private static final int BCRYPT_COST = 12;

    private static final String VALID_HASH = new BCryptPasswordEncoder(BCRYPT_COST).encode("secret");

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
        verify(persons).findLocalAccountByUsername("missing");
    }

    @Test
    void aPasswordOver72Utf8BytesIsRejectedBeforeAnyComparison() {
        // given
        LocalPassword passwords = mock(LocalPassword.class);
        PersonService persons = mock(PersonService.class);
        LocalLogin login = loginWith(passwords, persons);
        String multibyte = "ą".repeat(37);

        // when
        ApiException exception =
                catchThrowableOfType(() -> login.authenticate("alice", multibyte, ADDRESS), ApiException.class);

        // then
        assertThat(exception.getErrorCode()).isEqualTo(LocalLoginError.INVALID_CREDENTIALS);
        verifyNoInteractions(passwords);
    }

    @Test
    void newPasswordsHaveACharacterMinimumAndAByteMaximum() {
        // given
        String minimum = "a".repeat(15);
        String maximum = "ą".repeat(36);

        // when
        boolean shortPassword = LocalPassword.isValidNewPassword(minimum.substring(1));
        boolean longPassword = LocalPassword.isValidNewPassword(maximum + "a");

        // then
        assertThat(shortPassword).isFalse();
        assertThat(longPassword).isFalse();
        assertThat(LocalPassword.isValidNewPassword(minimum)).isTrue();
        assertThat(LocalPassword.isValidNewPassword(maximum)).isTrue();
    }

    private static LocalLogin loginWith(LocalPassword passwords, PersonService persons) {
        when(persons.hasLocalAccounts()).thenReturn(true);
        return new LocalLogin(persons, mock(SecurityEventRecorder.class), passwords);
    }
}
