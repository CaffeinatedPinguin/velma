package dev.velma.notifications.internal;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.PersonId;
import dev.velma.notifications.NotificationMessage;
import dev.velma.notifications.NotificationProperties;
import dev.velma.notifications.NotificationService;
import dev.velma.testsupport.PostgresIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * A run whose lease expired must not overwrite the result of the newer claim: every result write
 * carries the claim token and only changes the row while that claim is current.
 */
class LateDeliveryResultIntegrationTest extends PostgresIntegrationTest {

    private static final Instant BASE = Instant.parse("2026-01-01T00:00:00Z");

    private static final String KEY = "late";

    private static final int WAIT_SECONDS = 30;

    private static final PersonId PERSON = new PersonId(UUID.randomUUID());

    private Instant afterLease;

    @BeforeEach
    void reset() {
        clock().pinAt(BASE);
        jdbc().sql("delete from notification_delivery").update();
        NotificationMessage message =
                new NotificationMessage(PERSON, "task.reminder", Map.of("title", "Task"), "/late");

        bean(NotificationService.class).schedule(message, BASE, KEY);
        NotificationProperties properties = bean(NotificationProperties.class);
        afterLease = BASE.plus(properties.lease()).plusSeconds(1);
    }

    @AfterEach
    void clearClock() {
        clock().clearPin();
    }

    @Test
    void aStaleSuccessLeavesTheNewerClaimUntouched() {
        // given
        ClaimedDelivery stale = claimOne(BASE);
        ClaimedDelivery fresh = claimOne(afterLease);
        // when
        store().markSent(stale);
        // then
        assertThat(status()).isEqualTo("PENDING");
        assertThat(claimedAt()).isEqualTo(afterLease);
        assertThat(claimToken()).isEqualTo(fresh.claimToken());
    }

    @Test
    void aStaleFailureLeavesTheNewerClaimUntouched() {
        // given
        ClaimedDelivery stale = claimOne(BASE);
        ClaimedDelivery fresh = claimOne(afterLease);
        // when
        boolean exhausted = store().markFailed(stale, afterLease);
        // then
        assertThat(exhausted).isFalse();
        assertThat(status()).isEqualTo("PENDING");
        assertThat(claimedAt()).isEqualTo(afterLease);
        assertThat(claimToken()).isEqualTo(fresh.claimToken());
        assertThat(attempts()).isZero();
    }

    @Test
    void aStalePermanentFailureLeavesTheNewerClaimUntouched() {
        // given
        ClaimedDelivery stale = claimOne(BASE);
        ClaimedDelivery fresh = claimOne(afterLease);
        // when
        store().markPermanentlyFailed(stale);
        // then
        assertThat(status()).isEqualTo("PENDING");
        assertThat(claimedAt()).isEqualTo(afterLease);
        assertThat(claimToken()).isEqualTo(fresh.claimToken());
        assertThat(attempts()).isZero();
    }

    @Test
    void aStaleReleaseLeavesTheNewerClaimUntouched() {
        // given
        ClaimedDelivery stale = claimOne(BASE);
        ClaimedDelivery fresh = claimOne(afterLease);
        // when
        store().release(List.of(stale));
        // then
        assertThat(status()).isEqualTo("PENDING");
        assertThat(claimedAt()).isEqualTo(afterLease);
        assertThat(claimToken()).isEqualTo(fresh.claimToken());
    }

    @Test
    void anOldSuccessDoesNotOverwriteANewerFailure() {
        // given
        ClaimedDelivery stale = claimOne(BASE);
        ClaimedDelivery fresh = claimOne(afterLease);
        store().markFailed(fresh, afterLease);
        // when
        store().markSent(stale);
        // then
        assertThat(status()).isEqualTo("PENDING");
        assertThat(attempts()).isEqualTo(1);
        assertThat(claimedAt()).isNull();
        assertThat(claimToken()).isNull();
    }

    @Test
    void aLateResultRacingWithTheNewerResultKeepsTheNewerResult() throws Exception {
        // given
        ClaimedDelivery stale = claimOne(BASE);
        ClaimedDelivery fresh = claimOne(afterLease);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Void> late = executor.submit(markSentAfter(start, stale));
            Future<Void> current = executor.submit(markFailedAfter(start, fresh));
            // when both instances record their result at the same time
            start.countDown();
            late.get(WAIT_SECONDS, TimeUnit.SECONDS);
            current.get(WAIT_SECONDS, TimeUnit.SECONDS);
        } finally {
            executor.shutdownNow();
        }

        // then the newer failure and the cleared lease remain, whatever the order was
        assertThat(status()).isEqualTo("PENDING");
        assertThat(attempts()).isEqualTo(1);
        assertThat(claimedAt()).isNull();
        assertThat(claimToken()).isNull();
    }

    @Test
    void aFinishedDeliveryClearsItsLeaseToken() {
        // given
        ClaimedDelivery fresh = claimOne(BASE);
        // when
        store().markSent(fresh);
        // then
        assertThat(status()).isEqualTo("SENT");
        assertThat(claimedAt()).isNull();
        assertThat(claimToken()).isNull();
    }

    private Callable<Void> markSentAfter(CountDownLatch start, ClaimedDelivery delivery) {
        return () -> {
            start.await();
            store().markSent(delivery);

            return null;
        };
    }

    private Callable<Void> markFailedAfter(CountDownLatch start, ClaimedDelivery delivery) {
        return () -> {
            start.await();
            store().markFailed(delivery, afterLease);

            return null;
        };
    }

    private ClaimedDelivery claimOne(Instant now) {
        List<ClaimedDelivery> claimed = store().claim(now, 1);
        assertThat(claimed).hasSize(1);

        return claimed.get(0);
    }

    private NotificationDeliveryStore store() {
        return bean(NotificationDeliveryStore.class);
    }

    private String status() {
        return jdbc().sql("select status from notification_delivery where deduplication_key = ?")
                .param(KEY)
                .query(String.class)
                .single();
    }

    private int attempts() {
        return jdbc().sql("select attempts from notification_delivery where deduplication_key = ?")
                .param(KEY)
                .query(Integer.class)
                .single();
    }

    private @Nullable Instant claimedAt() {
        return jdbc().sql("select claimed_at from notification_delivery where deduplication_key = ?")
                .param(KEY)
                .query(Timestamp.class)
                .optional()
                .map(Timestamp::toInstant)
                .orElse(null);
    }

    private @Nullable String claimToken() {
        return jdbc().sql("select claim_token from notification_delivery where deduplication_key = ?")
                .param(KEY)
                .query(String.class)
                .optional()
                .orElse(null);
    }

    private TestClock clock() {
        return bean(TestClock.class);
    }
}
