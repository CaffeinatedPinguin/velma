package dev.velma.security.local;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class LocalPasswordTest {

    @Test
    void newAndDummyHashesUseTheSameWorkFactor() {
        // given
        LocalPassword passwords = new LocalPassword();

        // when
        String encoded = passwords.encode("a long test password");
        String dummy = passwords.dummyHash();

        // then
        assertThat(encoded).startsWith("$2a$12$");
        assertThat(dummy).startsWith("$2a$12$");
    }

    @Test
    void acceptsFifteenCharactersAndRejectsShortOrBlankPasswords() {
        // given
        String minimum = "123456789012345";
        String shortPassword = "12345678901234";
        String blankPassword = "               ";

        // when
        boolean acceptsMinimum = LocalPassword.isValidNewPassword(minimum);
        boolean acceptsShort = LocalPassword.isValidNewPassword(shortPassword);
        boolean acceptsBlank = LocalPassword.isValidNewPassword(blankPassword);
        boolean acceptsNull = LocalPassword.isValidNewPassword(null);

        // then
        assertThat(acceptsMinimum).isTrue();
        assertThat(acceptsShort).isFalse();
        assertThat(acceptsBlank).isFalse();
        assertThat(acceptsNull).isFalse();
    }

    @Test
    void appliesThePasswordLengthLimitInUtf8Bytes() {
        // given
        String seventyTwoBytes = "😀".repeat(18);
        String seventySixBytes = "😀".repeat(19);

        // when
        boolean acceptsSeventyTwoBytes = LocalPassword.isValidNewPassword(seventyTwoBytes);
        boolean acceptsSeventySixBytes = LocalPassword.isValidNewPassword(seventySixBytes);
        boolean tooLong = LocalPassword.isTooLong(seventySixBytes);

        // then
        assertThat(acceptsSeventyTwoBytes).isTrue();
        assertThat(acceptsSeventySixBytes).isFalse();
        assertThat(tooLong).isTrue();
    }
}
