package dev.velma.tokens.internal;

import dev.velma.identity.LocalSessionCredentials;
import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.tokens.ApiToken;
import dev.velma.tokens.VerifiedApiToken;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Persistence of a person's API tokens and the hash lookup used by authentication. */
@Slf4j
@Component
@RequiredArgsConstructor
public class ApiTokenStore {

    private static final Duration USAGE_WRITE_INTERVAL = Duration.ofMinutes(1);

    private final ApiTokenRepository tokens;

    private final PersonService persons;

    @Transactional(readOnly = true)
    public List<ApiToken> list(PersonId person) {
        return tokens.findAllByPersonIdOrderByCreatedAtDescIdDesc(person.value()).stream()
                .map(ApiTokenStore::toApiToken)
                .toList();
    }

    @Transactional
    public ApiToken create(UUID personId, ApiTokenValues values) {
        return create(personId, values, null);
    }

    /**
     * Stores a new token; a local browser session must still match the locked account row so a
     * password change racing with issuance cannot leave a usable token from stale credentials.
     */
    @Transactional
    public ApiToken create(UUID personId, ApiTokenValues values, @Nullable LocalSessionCredentials localSession) {
        if (localSession != null && !persons.lockLocalAccountCurrent(new PersonId(personId), localSession)) {
            log.debug("Rejected an API token request of person {}: the local session is not current.", personId);
            throw new ApiException(CommonError.UNAUTHENTICATED);
        }

        ApiTokenEntity entity = new ApiTokenEntity(UUID.randomUUID(), personId, values);
        ApiTokenEntity saved = tokens.saveAndFlush(entity);

        return toApiToken(saved);
    }

    @Transactional
    public RevocationResult revoke(PersonId person, UUID id, Instant now) {
        Optional<ApiTokenEntity> found = tokens.findByIdAndPersonId(id, person.value());
        if (found.isEmpty()) {
            return new RevocationResult(false, false);
        }

        ApiTokenEntity entity = found.get();
        boolean newlyRevoked = entity.getRevokedAt() == null;
        if (newlyRevoked) {
            entity.revoke(now);
            tokens.flush();
        }

        return new RevocationResult(true, newlyRevoked);
    }

    /**
     * Finds a token by its hash and checks validity: revoked, expired, missing person and an account
     * with a temporary password are rejected. A valid token records its last use in the same
     * transaction through a conditional update that preserves concurrent revocations.
     */
    @Transactional
    public VerificationResult verify(String tokenHash, Instant now) {
        Optional<ApiTokenEntity> found = tokens.findByTokenHash(tokenHash);
        VerificationResult result = new VerificationResult(Optional.empty(), null);
        if (found.isPresent()) {
            result = verifyFound(found.get(), now);
        }

        return result;
    }

    private VerificationResult verifyFound(ApiTokenEntity entity, Instant now) {
        UUID personId = entity.getPersonId();
        @Nullable Instant expiresAt = entity.getExpiresAt();
        boolean expired = expiresAt != null && !expiresAt.isAfter(now);
        boolean revoked = entity.getRevokedAt() != null;
        boolean inactive = revoked || expired || !accountActive(personId);
        VerificationResult result;
        if (inactive) {
            log.debug("API token {} is inactive: revoked {}, expired {}.", entity.getId(), revoked, expired);
            result = new VerificationResult(Optional.empty(), new PersonId(personId));
        } else {
            recordUsage(entity, now);
            VerifiedApiToken verified = new VerifiedApiToken(entity.getId(), new PersonId(personId), entity.getScope());
            result = new VerificationResult(Optional.of(verified), null);
        }

        return result;
    }

    private void recordUsage(ApiTokenEntity entity, Instant now) {
        @Nullable Instant lastUsedAt = entity.getLastUsedAt();
        boolean due = lastUsedAt == null || !now.isBefore(lastUsedAt.plus(USAGE_WRITE_INTERVAL));
        if (due) {
            Instant threshold = now.minus(USAGE_WRITE_INTERVAL);
            tokens.recordUsageIfDue(entity.getId(), now, threshold);
        }
    }

    private boolean accountActive(UUID personId) {
        return persons.isAccountActive(new PersonId(personId));
    }

    private static ApiToken toApiToken(ApiTokenEntity entity) {
        return new ApiToken(
                entity.getId(),
                entity.getName(),
                entity.getPrefix(),
                entity.getScope(),
                entity.getCreatedAt(),
                entity.getLastUsedAt(),
                entity.getExpiresAt(),
                entity.getRevokedAt());
    }

    /** Whether the own token exists and whether this call revoked it now. */
    public record RevocationResult(boolean found, boolean newlyRevoked) {}

    /** A verified token, or the owner of a token rejected for being inactive. */
    public record VerificationResult(
            Optional<VerifiedApiToken> verified, @Nullable PersonId rejectedPersonId) {}
}
