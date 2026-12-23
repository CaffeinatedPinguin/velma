package dev.velma.tokens;

import dev.velma.identity.LocalSessionCredentials;
import dev.velma.identity.PersonId;
import dev.velma.tokens.internal.ApiTokenAudit;
import dev.velma.tokens.internal.ApiTokenGenerator;
import dev.velma.tokens.internal.ApiTokenStore;
import dev.velma.tokens.internal.ApiTokenValues;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/** The public API-token service: manage a person's tokens and verify a presented secret by hash. */
@Slf4j
@Service
@RequiredArgsConstructor
public class ApiTokenService {

    private static final String NAME_POINTER = "/name";

    private static final String SCOPE_POINTER = "/scope";

    private static final String EXPIRY_POINTER = "/expiresAt";

    private final ApiTokenStore store;

    private final ApiTokenGenerator generator;

    private final ApiTokenAudit audit;

    private final Clock clock;

    /** The tokens of the person, newest first, including revoked entries with their revocation time. */
    public List<ApiToken> list(PersonId person) {
        List<ApiToken> tokens = store.list(person);
        log.debug("Listed {} API tokens of person {}.", tokens.size(), person.value());

        return tokens;
    }

    /** Creates a token and returns its full secret once; only the hash and prefix are stored. */
    public CreatedApiToken create(
            PersonId person, @Nullable String name, @Nullable TokenScope scope, @Nullable Instant expiresAt) {
        ApiTokenSubmission submission = new ApiTokenSubmission(name, scope, expiresAt, null);
        return create(person, submission);
    }

    /** Creates a token and records the creation with the client address when one is available. */
    public CreatedApiToken create(PersonId person, ApiTokenSubmission submission) {
        return createWithSession(person, submission, null);
    }

    /** Creates a token for the request; a local browser session is locked and rechecked in the transaction. */
    public CreatedApiToken create(PersonId person, ApiTokenSubmission submission, HttpServletRequest httpRequest) {
        @Nullable Object attribute = httpRequest.getAttribute(LocalSessionCredentials.REQUEST_ATTRIBUTE);
        @Nullable
        LocalSessionCredentials localSession =
                attribute instanceof LocalSessionCredentials credentials ? credentials : null;

        return createWithSession(person, submission, localSession);
    }

    private CreatedApiToken createWithSession(
            PersonId person, ApiTokenSubmission submission, @Nullable LocalSessionCredentials localSession) {
        String validName = requireValidName(submission.name());
        @Nullable TokenScope scope = submission.scope();
        if (scope == null) {
            log.debug("Rejected an API token of person {}: no scope.", person.value());
            throw ApiException.atField(CommonError.VALIDATION_FAILED, SCOPE_POINTER);
        }

        requireFutureExpiry(submission.expiresAt());
        ApiTokenGenerator.GeneratedToken generated = generator.generate();
        ApiTokenValues values =
                new ApiTokenValues(validName, generated.prefix(), generated.hash(), scope, submission.expiresAt());

        ApiToken created = store.create(person.value(), values, localSession);
        UUID personId = person.value();
        audit.created(personId, submission.clientAddress());
        log.info("Created API token {} of person {}.", created.id(), personId);

        return new CreatedApiToken(created, generated.value());
    }

    /** Revokes the person's token; an unknown or another person's token is not found. */
    public void revoke(PersonId person, UUID id) {
        revoke(person, id, null);
    }

    /** Revokes the person's token and records the revocation with the client address. */
    public void revoke(PersonId person, UUID id, @Nullable String clientAddress) {
        ApiTokenStore.RevocationResult result = store.revoke(person, id, clock.instant());
        if (!result.found()) {
            log.debug("Rejected a revoke: API token {} of person {} does not exist.", id, person.value());
            throw TokenError.TOKEN_NOT_FOUND.exception();
        }

        if (!result.newlyRevoked()) {
            log.debug("API token {} of person {} was already revoked.", id, person.value());
        }

        if (result.newlyRevoked()) {
            UUID personId = person.value();
            audit.revoked(personId, clientAddress);
            log.info("Revoked API token {} of person {}.", id, personId);
        }
    }

    /** Verifies a presented token by its hash and records its last use when active. */
    public Optional<VerifiedApiToken> verify(String rawToken) {
        return verify(rawToken, null);
    }

    /** The non-secret SHA-256 fingerprint used to limit a presented token before its lookup. */
    public static String fingerprint(String rawToken) {
        return ApiTokenGenerator.hash(rawToken);
    }

    /** Verifies a presented token and audits a known rejected owner; the value is never logged. */
    public Optional<VerifiedApiToken> verify(String rawToken, @Nullable String clientAddress) {
        String hash = ApiTokenGenerator.hash(rawToken);
        ApiTokenStore.VerificationResult result = store.verify(hash, clock.instant());
        Optional<VerifiedApiToken> verified = result.verified();
        if (verified.isPresent()) {
            VerifiedApiToken accepted = verified.get();
            UUID tokenId = accepted.id();
            UUID personId = accepted.personId().value();
            log.debug("Accepted API token {} of person {}.", tokenId, personId);

            return verified;
        }

        @Nullable PersonId rejected = result.rejectedPersonId();
        if (rejected != null) {
            UUID personId = rejected.value();
            audit.rejected(personId, clientAddress);
            log.info("Rejected API token of person {}.", personId);
        } else {
            log.info("Rejected an unknown API token.");
        }

        return Optional.empty();
    }

    private static String requireValidName(@Nullable String name) {
        if (name == null) {
            log.debug("Rejected an API token name: it is missing.");
            throw ApiException.atField(TokenError.TOKEN_NAME_INVALID, NAME_POINTER);
        }

        String trimmed = name.strip();
        int length = trimmed.codePointCount(0, trimmed.length());
        if (trimmed.isEmpty() || !TokenLimits.isValidNameLength(length)) {
            log.debug("Rejected an API token name: the length {} is out of range.", length);
            throw ApiException.atField(TokenError.TOKEN_NAME_INVALID, NAME_POINTER);
        }

        return trimmed;
    }

    private void requireFutureExpiry(@Nullable Instant expiresAt) {
        if (expiresAt != null && !expiresAt.isAfter(clock.instant())) {
            log.debug("Rejected an API token expiry: it is not in the future.");
            throw ApiException.atField(TokenError.TOKEN_EXPIRY_INVALID, EXPIRY_POINTER);
        }
    }
}
