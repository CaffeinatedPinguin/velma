package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.PersonId;
import dev.velma.notifications.internal.NotificationDeliveryStore;
import dev.velma.notifications.internal.NotificationDeliveryTask;
import dev.velma.testsupport.NotificationChannelProbe;
import dev.velma.testsupport.PostgresIntegrationTest;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.TestClock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ParallelClaimIntegrationTest extends PostgresIntegrationTest {

    private static final Instant BASE = Instant.parse("2026-01-01T00:00:00Z");

    private static final int DELIVERY_COUNT = 200;

    private static final int WAIT_SECONDS = 120;

    private static final PersonId PERSON = new PersonId(UUID.randomUUID());

    @BeforeEach
    void reset() {
        probe().reset();
        clock().pinAt(BASE);
        jdbc().sql("delete from notification_delivery").update();
    }

    @AfterEach
    void clearClock() {
        clock().clearPin();
    }

    @Test
    void twoParallelRunsSendEveryDeliveryExactlyOnce() throws Exception {
        // given
        scheduleDeliveries();
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Void> first = executor.submit(runOnce(ready, start));
            Future<Void> second = executor.submit(runOnce(ready, start));
            // when
            assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            first.get(WAIT_SECONDS, TimeUnit.SECONDS);
            second.get(WAIT_SECONDS, TimeUnit.SECONDS);
        } finally {
            executor.shutdownNow();
        }
        // then
        NotificationChannelProbe channel = probe();
        assertThat(channel.totalSends()).isEqualTo(DELIVERY_COUNT);
        for (int index = 0; index < DELIVERY_COUNT; index++) {
            assertThat(channel.sends("/parallel/" + index))
                    .as("delivery %d", index)
                    .isEqualTo(1);
        }
        assertThat(sentRows()).isEqualTo(DELIVERY_COUNT);
    }

    @Test
    void twoParallelSchedulesWithTheSameNewKeyCreateOnlyOneDeliveryWithoutAnException() throws Exception {
        // given
        NotificationService service = bean(NotificationService.class);
        NotificationMessage message =
                new NotificationMessage(PERSON, "task.reminder", Map.of("title", "Task"), "/race");
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Void> first = executor.submit(scheduleOnce(service, message, ready, start));
            Future<Void> second = executor.submit(scheduleOnce(service, message, ready, start));
            // when both callers pass the existence check before either inserts the row
            assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            first.get(WAIT_SECONDS, TimeUnit.SECONDS);
            second.get(WAIT_SECONDS, TimeUnit.SECONDS);
        } finally {
            executor.shutdownNow();
        }
        // then the unique index settles the race and the service swallows the duplicate
        assertThat(count("race")).isEqualTo(1);
    }

    @Test
    void claimingRunsTheSameNumberOfQueriesRegardlessOfTheNumberOfRows() {
        // when
        int oneRow = claimSelectsFor(1);
        int severalRows = claimSelectsFor(5);
        // then the claim and its single parameter read do not grow with the batch
        assertThat(severalRows).isEqualTo(oneRow).isGreaterThan(0);
    }

    private Callable<Void> scheduleOnce(
            NotificationService service, NotificationMessage message, CountDownLatch ready, CountDownLatch start) {
        return () -> {
            ready.countDown();
            start.await();
            service.schedule(message, BASE, "race");
            return null;
        };
    }

    private int claimSelectsFor(int count) {
        jdbc().sql("delete from notification_delivery").update();
        NotificationService service = bean(NotificationService.class);
        for (int index = 0; index < count; index++) {
            NotificationMessage message = new NotificationMessage(
                    PERSON, "task.reminder", Map.of("title", "Task"), "/count/" + count + "/" + index);
            service.schedule(message, BASE, "count-" + count + "-" + index);
        }
        QueryCountingDataSource counting = countingDataSource();
        counting.reset();
        bean(NotificationDeliveryStore.class).claim(BASE);
        return counting.selectCount();
    }

    private QueryCountingDataSource countingDataSource() {
        return (QueryCountingDataSource) bean(DataSource.class);
    }

    private Callable<Void> runOnce(CountDownLatch ready, CountDownLatch start) {
        NotificationDeliveryTask task = bean(NotificationDeliveryTask.class);
        return () -> {
            ready.countDown();
            start.await();
            task.run();
            return null;
        };
    }

    private void scheduleDeliveries() {
        NotificationService service = bean(NotificationService.class);
        List<NotificationMessage> messages = new ArrayList<>(DELIVERY_COUNT);
        for (int index = 0; index < DELIVERY_COUNT; index++) {
            messages.add(
                    new NotificationMessage(PERSON, "task.reminder", Map.of("title", "Task"), "/parallel/" + index));
        }
        for (int index = 0; index < DELIVERY_COUNT; index++) {
            service.schedule(messages.get(index), BASE, "parallel-" + index);
        }
    }

    private long sentRows() {
        return jdbc().sql("select count(*) from notification_delivery where status = 'SENT'")
                .query(Long.class)
                .single();
    }

    private long count(String key) {
        return jdbc().sql("select count(*) from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(Long.class)
                .single();
    }

    private NotificationChannelProbe probe() {
        return bean(NotificationChannelProbe.class);
    }

    private TestClock clock() {
        return bean(TestClock.class);
    }
}
