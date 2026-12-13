package dev.velma.notifications.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import dev.velma.identity.PersonId;
import dev.velma.notifications.NotificationChannel;
import dev.velma.notifications.NotificationMessage;
import dev.velma.notifications.NotificationProperties;
import dev.velma.notifications.SendResult;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.invocation.InvocationOnMock;
import org.mockito.stubbing.Answer;

class NotificationDeliveryBudgetTest {

    private static final Instant START = Instant.parse("2026-01-01T00:00:00Z");

    private static final Duration RUN_BUDGET = Duration.ofSeconds(30);

    private static final Duration SEND_TIME = Duration.ofSeconds(10);

    private static final int DUE = 20;

    private static final PersonId PERSON = new PersonId(UUID.randomUUID());

    private static final NotificationMessage MESSAGE =
            new NotificationMessage(PERSON, "task.reminder", Map.of("title", "Task"), "/tasks/1");

    private static final List<Duration> RETRY_DELAYS = List.of(Duration.ofMinutes(1));

    @Test
    void aRunStopsStartingSendsAfterItsBudgetAndReleasesTheClaimedRest() {
        // given
        MutableClock clock = new MutableClock(START);
        NotificationDeliveryStore store = storeWithDueRows();
        AtomicInteger sends = new AtomicInteger();
        NotificationChannel channel = message -> {
            sends.incrementAndGet();
            clock.advance(SEND_TIME);
            return SendResult.success();
        };
        NotificationDeliveryTask task = new NotificationDeliveryTask(store, channel, clock, properties());

        // when
        task.run();

        // then the budget allowed three sends and no further claim started
        assertThat(sends.get()).isEqualTo(3);
        verify(store, times(1)).claim(any(Instant.class), anyInt());
        // then the seven claimed but unsent rows went back to the queue instead of waiting for the lease
        ArgumentCaptor<List<ClaimedDelivery>> released = releasedClaims();
        verify(store).release(released.capture());
        assertThat(released.getValue()).hasSize(7);
    }

    @Test
    void aRunWithoutDueRowsClaimsNothingElse() {
        // given
        MutableClock clock = new MutableClock(START);
        NotificationDeliveryStore store = mock(NotificationDeliveryStore.class);
        doReturn(List.of()).when(store).claim(any(Instant.class), anyInt());
        NotificationChannel channel = message -> SendResult.success();
        NotificationDeliveryTask task = new NotificationDeliveryTask(store, channel, clock, properties());

        // when
        task.run();

        // then
        verify(store, times(1)).claim(any(Instant.class), anyInt());
        verify(store, times(0)).release(any());
    }

    @SuppressWarnings("unchecked")
    private static ArgumentCaptor<List<ClaimedDelivery>> releasedClaims() {
        return ArgumentCaptor.forClass(List.class);
    }

    private static NotificationDeliveryStore storeWithDueRows() {
        NotificationDeliveryStore store = mock(NotificationDeliveryStore.class);
        doAnswer(new DueRowsAnswer()).when(store).claim(any(Instant.class), anyInt());
        return store;
    }

    private static NotificationProperties properties() {
        return new NotificationProperties(
                Duration.ofMinutes(1),
                RUN_BUDGET,
                Duration.ofHours(24),
                Duration.ofMinutes(5),
                Duration.ofDays(30),
                100,
                RETRY_DELAYS);
    }

    /** Answers each claim with the next due chunk, up to {@link #DUE} rows in the whole run. */
    private static final class DueRowsAnswer implements Answer<List<ClaimedDelivery>> {

        private int next;

        @Override
        public List<ClaimedDelivery> answer(InvocationOnMock invocation) {
            int limit = invocation.getArgument(1);
            List<ClaimedDelivery> chunk = new ArrayList<>();
            while (chunk.size() < limit && next < DUE) {
                String claimToken = UUID.randomUUID().toString();
                chunk.add(new ClaimedDelivery(UUID.randomUUID(), claimToken, 0, MESSAGE));
                next++;
            }
            return chunk;
        }
    }

    /** A clock the channel moves forward by the time one send takes. */
    private static final class MutableClock extends Clock {

        private final AtomicReference<Instant> now;

        private MutableClock(Instant start) {
            this.now = new AtomicReference<>(start);
        }

        private void advance(Duration duration) {
            now.updateAndGet(current -> current.plus(duration));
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
            return now.get();
        }
    }
}
