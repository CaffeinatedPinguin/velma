package dev.velma.security;

import java.time.Duration;
import java.util.Optional;

/** A keyed request limiter port; keys are non-secret token fingerprints or client buckets. */
public interface RateLimiter {

    /** Consumes one request for the key; returns the wait when the limit is already reached. */
    Optional<Duration> tryAcquire(String key);

    /** Checks whether the key is already at its limit without consuming a request. */
    Optional<Duration> waitIfLimited(String key);
}
