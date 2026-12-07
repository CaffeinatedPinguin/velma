package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;
import static org.assertj.core.api.Assertions.assertThatNoException;

import java.time.Duration;
import org.junit.jupiter.api.Test;

class TaskReminderPropertiesTest {

    private static final Duration PERIOD = Duration.ofMinutes(1);

    private static final Duration PAST = Duration.ofHours(1);

    private static final Duration FUTURE = Duration.ofDays(30);

    private static final Duration RETENTION = Duration.ofDays(30);

    @Test
    void acceptsTheDefaults() {
        assertThatNoException().isThrownBy(() -> new TaskReminderProperties(PERIOD, PAST, FUTURE, RETENTION, 100));
    }

    @Test
    void rejectsAFutureWindowShorterThanTheLongestReminderPlusOnePeriod() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> new TaskReminderProperties(PERIOD, PAST, Duration.ofDays(7), RETENTION, 100));
    }

    @Test
    void rejectsAPastWindowLongerThanTheNotificationRetention() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> new TaskReminderProperties(PERIOD, Duration.ofDays(31), FUTURE, RETENTION, 100));
    }
}
