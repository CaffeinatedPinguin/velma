package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;

class NotificationPropertiesTest {

    private static final Duration DELIVERY_PERIOD = Duration.ofMinutes(1);

    private static final Duration RUN_BUDGET = Duration.ofSeconds(45);

    private static final Duration RETENTION_PERIOD = Duration.ofHours(24);

    private static final Duration LEASE = Duration.ofMinutes(5);

    private static final Duration RETENTION = Duration.ofDays(30);

    private static final int BATCH_SIZE = 100;

    private static final List<Duration> RETRY_DELAYS =
            List.of(Duration.ofMinutes(1), Duration.ofMinutes(5), Duration.ofMinutes(15), Duration.ofHours(1));

    @Test
    void theDelayFollowsTheConfiguredList() {
        // given
        NotificationProperties properties = properties(RETRY_DELAYS);
        // when
        Duration first = properties.retryDelay(1);
        Duration second = properties.retryDelay(2);
        Duration third = properties.retryDelay(3);
        Duration fourth = properties.retryDelay(4);
        Duration later = properties.retryDelay(9);
        // then
        assertThat(first).isEqualTo(Duration.ofMinutes(1));
        assertThat(second).isEqualTo(Duration.ofMinutes(5));
        assertThat(third).isEqualTo(Duration.ofMinutes(15));
        assertThat(fourth).isEqualTo(Duration.ofHours(1));
        assertThat(later).isEqualTo(Duration.ofHours(1));
    }

    @Test
    void theAttemptAfterTheListIsExhausted() {
        // given
        NotificationProperties properties = properties(RETRY_DELAYS);
        // when
        boolean afterFourth = properties.isExhausted(4);
        boolean afterFifth = properties.isExhausted(5);
        // then
        assertThat(afterFourth).isFalse();
        assertThat(afterFifth).isTrue();
    }

    @Test
    void aFailedAttemptCountStartsAtOne() {
        // given
        NotificationProperties properties = properties(RETRY_DELAYS);
        // when
        assertThatThrownBy(() -> properties.retryDelay(0)).isInstanceOf(IllegalArgumentException.class);
        // then
        assertThat(properties.retryDelay(1)).isEqualTo(Duration.ofMinutes(1));
    }

    @Test
    void invalidSettingsAreRejected() {
        // when
        assertThatThrownBy(() -> new NotificationProperties(
                        Duration.ZERO, RUN_BUDGET, RETENTION_PERIOD, LEASE, RETENTION, BATCH_SIZE, RETRY_DELAYS))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new NotificationProperties(
                        DELIVERY_PERIOD, Duration.ZERO, RETENTION_PERIOD, LEASE, RETENTION, BATCH_SIZE, RETRY_DELAYS))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new NotificationProperties(
                        DELIVERY_PERIOD,
                        RETENTION_PERIOD,
                        RETENTION_PERIOD,
                        LEASE,
                        RETENTION,
                        BATCH_SIZE,
                        RETRY_DELAYS))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new NotificationProperties(
                        DELIVERY_PERIOD, RUN_BUDGET, Duration.ZERO, LEASE, RETENTION, BATCH_SIZE, RETRY_DELAYS))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new NotificationProperties(
                        DELIVERY_PERIOD,
                        RUN_BUDGET,
                        RETENTION_PERIOD,
                        Duration.ZERO,
                        RETENTION,
                        BATCH_SIZE,
                        RETRY_DELAYS))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new NotificationProperties(
                        DELIVERY_PERIOD, RUN_BUDGET, RETENTION_PERIOD, LEASE, Duration.ZERO, BATCH_SIZE, RETRY_DELAYS))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new NotificationProperties(
                        DELIVERY_PERIOD, RUN_BUDGET, RETENTION_PERIOD, LEASE, RETENTION, 0, RETRY_DELAYS))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> properties(List.of())).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> properties(List.of(Duration.ZERO))).isInstanceOf(IllegalArgumentException.class);
        // then
        NotificationProperties valid = properties(RETRY_DELAYS);
        assertThat(valid.batchSize()).isEqualTo(BATCH_SIZE);
        assertThat(valid.runBudget()).isEqualTo(RUN_BUDGET);
    }

    @Test
    void theRunBudgetMustStayBelowTheDeliveryPeriod() {
        // when
        // then a budget equal to or longer than the period would let one run overlap the next
        assertThatThrownBy(() -> new NotificationProperties(
                        DELIVERY_PERIOD, DELIVERY_PERIOD, RETENTION_PERIOD, LEASE, RETENTION, BATCH_SIZE, RETRY_DELAYS))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("velma.notifications.run-budget");
        assertThatThrownBy(() -> new NotificationProperties(
                        DELIVERY_PERIOD,
                        DELIVERY_PERIOD.plusSeconds(1),
                        RETENTION_PERIOD,
                        LEASE,
                        RETENTION,
                        BATCH_SIZE,
                        RETRY_DELAYS))
                .isInstanceOf(IllegalArgumentException.class);
    }

    private static NotificationProperties properties(List<Duration> retryDelays) {
        return new NotificationProperties(
                DELIVERY_PERIOD, RUN_BUDGET, RETENTION_PERIOD, LEASE, RETENTION, BATCH_SIZE, retryDelays);
    }
}
