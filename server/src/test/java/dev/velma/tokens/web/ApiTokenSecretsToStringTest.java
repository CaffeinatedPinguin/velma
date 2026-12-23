package dev.velma.tokens.web;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.tokens.ApiToken;
import dev.velma.tokens.CreatedApiToken;
import dev.velma.tokens.TokenScope;
import dev.velma.tokens.internal.ApiTokenGenerator.GeneratedToken;
import dev.velma.tokens.internal.ApiTokenValues;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ApiTokenSecretsToStringTest {

    private static final String SECRET = "vl_secret-token-value-0123456789abcdefghijklmnopqrstuvwxyz";

    private static final String HASH = "hash-value-never-printed";

    @Test
    void theGeneratedTokenNeverPrintsItsValueOrHash() {
        // given
        GeneratedToken generated = new GeneratedToken(SECRET, "vl_secret-t", HASH);

        // when
        String printed = generated.toString();

        // then
        assertThat(printed).doesNotContain(SECRET).doesNotContain(HASH);
    }

    @Test
    void theCreatedTokenNeverPrintsItsValue() {
        // given
        ApiToken apiToken = new ApiToken(
                UUID.randomUUID(), "name", "vl_secret-t", TokenScope.READ, Instant.EPOCH, null, null, null);

        CreatedApiToken created = new CreatedApiToken(apiToken, SECRET);

        // when
        String printed = created.toString();

        // then
        assertThat(printed).doesNotContain(SECRET);
    }

    @Test
    void theCreatedTokenResponseNeverPrintsItsValue() {
        // given
        CreatedApiTokenResponse response = new CreatedApiTokenResponse(
                UUID.randomUUID(), "name", "vl_secret-t", TokenScope.READ, Instant.EPOCH, null, null, null, SECRET);

        // when
        String printed = response.toString();

        // then
        assertThat(printed).doesNotContain(SECRET);
    }

    @Test
    void theStoredTokenValuesNeverPrintTheHash() {
        // given
        ApiTokenValues values = new ApiTokenValues("name", "vl_secret-prefix", HASH, TokenScope.READ, Instant.EPOCH);

        // when
        String printed = values.toString();

        // then
        assertThat(printed).doesNotContain(HASH).doesNotContain(SECRET).doesNotContain("vl_secret-prefix");
    }
}
