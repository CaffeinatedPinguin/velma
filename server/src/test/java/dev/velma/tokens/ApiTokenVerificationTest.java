package dev.velma.tokens;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import dev.velma.tokens.internal.ApiTokenAudit;
import dev.velma.tokens.internal.ApiTokenGenerator;
import dev.velma.tokens.internal.ApiTokenStore;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

/** The lookup passes only the SHA-256 hash to persistence, never the raw token value. */
class ApiTokenVerificationTest {

    private static final String RAW_TOKEN = "vl_presented-secret-value";

    @Test
    void verifyLooksUpByHashAndNeverPassesTheRawValue() {
        // given
        ApiTokenStore store = mock(ApiTokenStore.class);
        ApiTokenStore.VerificationResult result = new ApiTokenStore.VerificationResult(Optional.empty(), null);
        String hashMatcher = anyString();
        Instant timeMatcher = any();
        when(store.verify(hashMatcher, timeMatcher)).thenReturn(result);
        Clock clock = Clock.fixed(Instant.EPOCH, ZoneOffset.UTC);
        ApiTokenGenerator generator = new ApiTokenGenerator();
        ApiTokenAudit audit = mock(ApiTokenAudit.class);
        ApiTokenService service = new ApiTokenService(store, generator, audit, clock);

        // when
        Optional<VerifiedApiToken> verified = service.verify(RAW_TOKEN);

        // then
        assertThat(verified).isEmpty();
        ArgumentCaptor<String> hash = ArgumentCaptor.forClass(String.class);
        verify(store).verify(hash.capture(), any());
        String expectedHash = ApiTokenGenerator.hash(RAW_TOKEN);
        String capturedHash = hash.getValue();
        assertThat(capturedHash).isEqualTo(expectedHash).isNotEqualTo(RAW_TOKEN);
    }
}
