package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class WindowRateLimiterTest {

    private static final Instant BASE = Instant.parse("2026-05-01T12:00:00Z");

    @Test
    void limitsEachKeyIndependentlyAndResetsAfterTheWindowExpires() {
        // given
        MutableClock clock = new MutableClock(BASE);
        WindowRateLimiter limiter =
                new WindowRateLimiter(clock, new TokenRateLimitProperties(2, Duration.ofSeconds(30)));

        // when
        Optional<Duration> first = limiter.tryAcquire("first");
        Optional<Duration> second = limiter.tryAcquire("first");
        Optional<Duration> limited = limiter.tryAcquire("first");
        Optional<Duration> waited = limiter.waitIfLimited("first");
        Optional<Duration> otherKey = limiter.tryAcquire("second");
        clock.set(BASE.plusSeconds(30));
        Optional<Duration> afterWindow = limiter.tryAcquire("first");

        // then
        assertThat(first).isEmpty();
        assertThat(second).isEmpty();
        assertThat(limited).contains(Duration.ofSeconds(30));
        assertThat(waited).contains(Duration.ofSeconds(30));
        assertThat(otherKey).isEmpty();
        assertThat(afterWindow).isEmpty();
    }

    @Test
    void expiredWindowsDoNotDelayAnotherKeyOrChangeItsRetryAfter() {
        // given
        MutableClock clock = new MutableClock(BASE);
        WindowRateLimiter limiter =
                new WindowRateLimiter(clock, new TokenRateLimitProperties(1, Duration.ofSeconds(30)));

        for (int index = 0; index < 1_000; index++) {
            assertThat(limiter.tryAcquire("expired-" + index)).isEmpty();
        }

        clock.set(BASE.plusSeconds(30));

        // when
        Optional<Duration> fresh = limiter.tryAcquire("fresh");
        Optional<Duration> limited = limiter.tryAcquire("fresh");

        // then
        assertThat(fresh).isEmpty();
        assertThat(limited).contains(Duration.ofSeconds(30));
        assertThat(limiter.waitIfLimited("expired-0")).isEmpty();
    }

    private static final class MutableClock extends Clock {

        private Instant now;

        private MutableClock(Instant now) {
            this.now = now;
        }

        private void set(Instant instant) {
            this.now = instant;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}
