package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.identity.PersonId;
import dev.velma.notifications.internal.NotificationDeliveryTask;
import dev.velma.notifications.internal.NotificationRetentionTask;
import dev.velma.testsupport.NotificationChannelProbe;
import dev.velma.testsupport.PostgresIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

class NotificationDeliveryIntegrationTest extends PostgresIntegrationTest {

    private static final Instant BASE = Instant.parse("2026-01-01T00:00:00Z");

    private static final PersonId PERSON = new PersonId(UUID.randomUUID());

    private static final List<Duration> BACKOFFS =
            List.of(Duration.ofMinutes(1), Duration.ofMinutes(5), Duration.ofMinutes(15), Duration.ofHours(1));

    private static final Instant AFTER_ONE_MINUTE = BASE.plus(Duration.ofMinutes(1));

    private static final Instant AFTER_LEASE = BASE.plus(Duration.ofMinutes(6));

    private static final Instant SIX_MINUTES_BEFORE_BASE = BASE.minus(Duration.ofMinutes(6));

    private static final int WAIT_SECONDS = 30;

    private static final int OUTER_TRANSACTION_ATTEMPTS = 10;

    @BeforeEach
    void reset() {
        probe().reset();
        clock().clearPin();
        jdbc().sql("delete from notification_delivery").update();
    }

    @AfterEach
    void clearClock() {
        clock().clearPin();
    }

    @Test
    void aSuccessfulSendMarksTheDeliverySent() {
        // given
        clock().pinAt(BASE);
        schedule("ok", "/ok", BASE);
        // when
        runDelivery();
        // then
        assertThat(status("ok")).isEqualTo("SENT");
        assertThat(sends("/ok")).isEqualTo(1);
        Map<String, String> sentParameters = probe().parameters("/ok");
        assertThat(sentParameters).containsExactlyEntriesOf(Map.of("title", "Task"));
    }

    @Test
    void aFailureIsRetriedAfterTheBackoff() {
        // given
        clock().pinAt(BASE);
        schedule("retry", "/retry", BASE);
        probe().fail("/retry");
        // when
        runDelivery();
        // then
        assertThat(status("retry")).isEqualTo("PENDING");
        assertThat(attempts("retry")).isEqualTo(1);
        assertThat(nextAttemptAt("retry")).isEqualTo(AFTER_ONE_MINUTE);
        probe().stopFailing("/retry");
        clock().pinAt(AFTER_ONE_MINUTE);
        runDelivery();
        assertThat(status("retry")).isEqualTo("SENT");
        assertThat(sends("/retry")).isEqualTo(2);
    }

    @Test
    void aPermanentFailureMarksTheDeliveryFailedOnTheFirstAttempt() {
        // given
        clock().pinAt(BASE);
        schedule("permanent", "/permanent", BASE);
        probe().failPermanently("/permanent");
        // when
        runDelivery();
        // then
        assertThat(status("permanent")).isEqualTo("FAILED");
        assertThat(attempts("permanent")).isEqualTo(1);
        assertThat(sends("/permanent")).isEqualTo(1);
    }

    @Test
    void fiveFailuresMarkTheDeliveryFailed() {
        // given
        clock().pinAt(BASE);
        schedule("exhausted", "/exhausted", BASE);
        probe().fail("/exhausted");
        Instant attemptAt = BASE;
        // when
        for (int attempt = 1; attempt <= 5; attempt++) {
            clock().pinAt(attemptAt);
            runDelivery();
            if (attempt < 5) {
                attemptAt = attemptAt.plus(BACKOFFS.get(attempt - 1));
            }
        }

        // then
        assertThat(status("exhausted")).isEqualTo("FAILED");
        assertThat(attempts("exhausted")).isEqualTo(5);
        assertThat(sends("/exhausted")).isEqualTo(5);
    }

    @Test
    void anExpiredLeaseReturnsTheDeliveryToTheQueue() {
        // given
        clock().pinAt(BASE);
        schedule("lease", "/lease", BASE);
        claimAsDeadProcess("lease");
        // when
        runDelivery();
        // then
        assertThat(status("lease")).isEqualTo("SENT");
        assertThat(sends("/lease")).isEqualTo(1);
    }

    @Test
    void theSameDeduplicationKeyCreatesOnlyOneDelivery() {
        // given
        clock().pinAt(BASE);
        schedule("deduplicated", "/first", BASE);
        schedule("deduplicated", "/second", BASE);
        // when
        runDelivery();
        // then
        assertThat(count("deduplicated")).isEqualTo(1);
        assertThat(sends("/first")).isEqualTo(1);
        assertThat(sends("/second")).isZero();
    }

    @Test
    void twoPersonsMayShareADeduplicationKey() {
        // given
        clock().pinAt(BASE);
        PersonId first = new PersonId(UUID.randomUUID());
        PersonId second = new PersonId(UUID.randomUUID());
        schedule(first, "shared", "/first", BASE);
        schedule(second, "shared", "/second", BASE);
        schedule(first, "shared", "/first-again", BASE);
        // when
        runDelivery();
        // then
        assertThat(rowsOf(first)).isEqualTo(1);
        assertThat(rowsOf(second)).isEqualTo(1);
        assertThat(sends("/first")).isEqualTo(1);
        assertThat(sends("/second")).isEqualTo(1);
        assertThat(sends("/first-again")).isZero();
    }

    @Test
    void aDuplicateInsideCallerTransactionsDoesNotFailTheirCommits() throws Exception {
        // given
        clock().pinAt(BASE);
        NotificationService service = bean(NotificationService.class);
        TransactionTemplate transaction = new TransactionTemplate(bean(PlatformTransactionManager.class));
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            for (int index = 0; index < OUTER_TRANSACTION_ATTEMPTS; index++) {
                String key = "outer-" + index;
                String url = "/outer/" + index;
                CountDownLatch start = new CountDownLatch(1);
                Future<Void> first = executor.submit(scheduleInTransaction(service, transaction, key, url, start));
                Future<Void> second = executor.submit(scheduleInTransaction(service, transaction, key, url, start));
                // when both caller transactions schedule the same key
                start.countDown();
                assertThatCode(() -> first.get(WAIT_SECONDS, TimeUnit.SECONDS)).doesNotThrowAnyException();
                assertThatCode(() -> second.get(WAIT_SECONDS, TimeUnit.SECONDS)).doesNotThrowAnyException();
            }
        } finally {
            executor.shutdownNow();
        }

        // then neither commit leaked the duplicate and the unique pair kept one row per key
        assertThat(countPrefix("outer-")).isEqualTo(OUTER_TRANSACTION_ATTEMPTS);
    }

    @Test
    void aChannelExceptionLeavesTheRestOfTheBatchForTheNextRun() {
        // given
        clock().pinAt(BASE);
        schedule("boom", "/boom", BASE);
        schedule("fine", "/fine", BASE);
        probe().throwFor("/boom");
        // when the channel throws, the run aborts after recording the failed attempt
        assertThatThrownBy(this::runDelivery).isInstanceOf(IllegalStateException.class);
        assertThat(status("boom")).isEqualTo("PENDING");
        assertThat(attempts("boom")).isEqualTo(1);
        probe().stopThrowing("/boom");
        clock().pinAt(AFTER_LEASE);
        runDelivery();
        // then the next run after the lease sends the rest of the batch
        assertThat(status("boom")).isEqualTo("SENT");
        assertThat(status("fine")).isEqualTo("SENT");
        assertThat(sends("/boom")).isEqualTo(2);
        assertThat(sends("/fine")).isEqualTo(1);
    }

    @Test
    void cancellingByPrefixRemovesOnlyPendingRowsOfThePersonWithLiteralWildcards() {
        // given
        clock().pinAt(BASE);
        PersonId person = new PersonId(UUID.randomUUID());
        PersonId other = new PersonId(UUID.randomUUID());
        schedule(person, "keep.a_b", "/a-underscore", BASE);
        schedule(person, "keep.a%b", "/a-percent", BASE);
        schedule(person, "keep.aXb", "/a-x", BASE);
        schedule(person, "keep.a\\b", "/a-backslash", BASE);
        schedule(person, "keep.other", "/a-other", BASE);
        schedule(person, "keep.a_b.sent", "/a-sent", BASE);
        schedule(other, "keep.a_b.other", "/b-underscore", BASE);
        markSent("keep.a_b.sent");
        // when
        bean(NotificationService.class).cancel(person, "keep.a_b");
        bean(NotificationService.class).cancel(person, "keep.a%b");
        bean(NotificationService.class).cancel(person, "keep.a\\b");
        // then
        assertThat(exists("keep.a_b")).isFalse();
        assertThat(exists("keep.a%b")).isFalse();
        assertThat(exists("keep.a\\b")).isFalse();
        assertThat(exists("keep.a_b.sent")).isTrue();
        assertThat(exists("keep.aXb")).isTrue();
        assertThat(exists("keep.other")).isTrue();
        assertThat(rowsOf(other)).isEqualTo(1);
        bean(NotificationService.class).cancel(person, "keep.aXb");
        assertThat(exists("keep.aXb")).isFalse();
    }

    @Test
    void cancellingAllByPrefixRemovesSentAndPendingRowsOfThePersonOnly() {
        // given
        clock().pinAt(BASE);
        PersonId person = new PersonId(UUID.randomUUID());
        PersonId other = new PersonId(UUID.randomUUID());
        schedule(person, "all.pending", "/all-pending", BASE);
        schedule(person, "all.sent", "/all-sent", BASE);
        schedule(other, "all.pending", "/all-other", BASE);
        markSent("all.sent");

        // when
        int removed = bean(NotificationService.class).cancelAll(person, "all.");

        // then the key of the other person is untouched even though it is identical to the removed one
        assertThat(removed).isEqualTo(2);
        assertThat(exists(person, "all.pending")).isFalse();
        assertThat(exists(person, "all.sent")).isFalse();
        assertThat(exists(other, "all.pending")).isTrue();
        assertThat(rowsOf(other)).isEqualTo(1);
    }

    @Test
    void retentionRemovesTerminalRowsOlderThanThirtyDays() {
        // given
        clock().pinAt(BASE);
        Instant old = BASE.minus(Duration.ofDays(31));
        schedule("old.sent", "/old-sent", old);
        schedule("recent.sent", "/recent-sent", BASE);
        runDelivery();
        schedule("old.failed", "/old-failed", old);
        markFailed("old.failed");
        schedule("old.pending", "/old-pending", old);
        // when
        runRetention();
        // then
        assertThat(exists("old.sent")).isFalse();
        assertThat(exists("old.failed")).isFalse();
        assertThat(exists("recent.sent")).isTrue();
        assertThat(exists("old.pending")).isTrue();
    }

    private void claimAsDeadProcess(String key) {
        jdbc().sql("update notification_delivery set claimed_at = ? where deduplication_key = ?")
                .param(SIX_MINUTES_BEFORE_BASE.atOffset(ZoneOffset.UTC))
                .param(key)
                .update();
    }

    private void markSent(String key) {
        jdbc().sql("update notification_delivery set status = 'SENT', claimed_at = null where deduplication_key = ?")
                .param(key)
                .update();
    }

    private void markFailed(String key) {
        jdbc().sql("update notification_delivery set status = 'FAILED', claimed_at = null where deduplication_key = ?")
                .param(key)
                .update();
    }

    private void schedule(String key, String url, Instant fireAt) {
        schedule(PERSON, key, url, fireAt);
    }

    private void schedule(PersonId person, String key, String url, Instant fireAt) {
        NotificationMessage message = new NotificationMessage(person, "task.reminder", Map.of("title", "Task"), url);
        bean(NotificationService.class).schedule(message, fireAt, key);
    }

    private void runDelivery() {
        bean(NotificationDeliveryTask.class).run();
    }

    private void runRetention() {
        bean(NotificationRetentionTask.class).run();
    }

    private static Callable<Void> scheduleInTransaction(
            NotificationService service,
            TransactionTemplate transaction,
            String key,
            String url,
            CountDownLatch start) {
        return () -> {
            start.await();
            NotificationMessage message =
                    new NotificationMessage(PERSON, "task.reminder", Map.of("title", "Task"), url);

            transaction.executeWithoutResult(status -> service.schedule(message, BASE, key));
            return null;
        };
    }

    private NotificationChannelProbe probe() {
        return bean(NotificationChannelProbe.class);
    }

    private int sends(String url) {
        return probe().sends(url);
    }

    private TestClock clock() {
        return bean(TestClock.class);
    }

    private String status(String key) {
        return jdbc().sql("select status from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(String.class)
                .single();
    }

    private int attempts(String key) {
        return jdbc().sql("select attempts from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(Integer.class)
                .single();
    }

    private Instant nextAttemptAt(String key) {
        OffsetDateTime next = jdbc().sql(
                        "select next_attempt_at from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(OffsetDateTime.class)
                .single();

        return next.toInstant();
    }

    private boolean exists(PersonId person, String key) {
        return count(person, key) > 0;
    }

    private long count(PersonId person, String key) {
        return jdbc().sql("select count(*) from notification_delivery where person_id = ? and deduplication_key = ?")
                .param(person.value())
                .param(key)
                .query(Long.class)
                .single();
    }

    private boolean exists(String key) {
        return count(key) > 0;
    }

    private long count(String key) {
        return jdbc().sql("select count(*) from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(Long.class)
                .single();
    }

    private long countPrefix(String prefix) {
        return jdbc().sql("select count(*) from notification_delivery where deduplication_key like ?")
                .param(prefix + "%")
                .query(Long.class)
                .single();
    }

    private long rowsOf(PersonId person) {
        return jdbc().sql("select count(*) from notification_delivery where person_id = ?")
                .param(person.value())
                .query(Long.class)
                .single();
    }
}
