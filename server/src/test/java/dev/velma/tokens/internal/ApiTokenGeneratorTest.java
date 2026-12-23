package dev.velma.tokens.internal;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import org.junit.jupiter.api.Test;

class ApiTokenGeneratorTest {

    private final ApiTokenGenerator generator = new ApiTokenGenerator();

    @Test
    void generatesUrlSafeTokensWithPrefixAndSha256Hash() throws Exception {
        // when
        ApiTokenGenerator.GeneratedToken first = generator.generate();
        ApiTokenGenerator.GeneratedToken second = generator.generate();

        // then
        String value = first.value();
        String prefix = first.prefix();
        String hash = first.hash();
        String secondValue = second.value();
        String secondHash = second.hash();
        String expectedPrefix = value.substring(0, 11);
        String expectedHash = expectedHash(value);
        assertThat(value).matches("^vl_[A-Za-z0-9_-]{43}$");
        assertThat(value).hasSize(46);
        assertThat(prefix).isEqualTo(expectedPrefix);
        assertThat(hash).hasSize(64).matches("^[0-9a-f]{64}$");
        assertThat(hash).isEqualTo(expectedHash);
        assertThat(hash).isNotEqualTo(value);
        assertThat(secondValue).isNotEqualTo(value);
        assertThat(secondHash).isNotEqualTo(hash);
    }

    @Test
    void hashIsDeterministicAndLowercaseHex() throws Exception {
        // given
        String value = "vl_fixed-token-value";

        // when
        String first = ApiTokenGenerator.hash(value);
        String second = ApiTokenGenerator.hash(value);

        // then
        String expected = expectedHash(value);
        assertThat(first).isEqualTo(second).isEqualTo(expected);
    }

    private static String expectedHash(String value) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
        byte[] hash = digest.digest(bytes);

        return HexFormat.of().formatHex(hash);
    }
}
