package dev.velma.background.internal;

import static java.util.concurrent.TimeUnit.MILLISECONDS;
import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.background.BackgroundTask;
import java.time.Duration;
import java.util.Objects;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.locks.LockSupport;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.task.TaskSchedulingAutoConfiguration;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

class BackgroundSchedulingTest {

    private static final Duration PERIOD = Duration.ofMillis(5);

    private static final long WAIT_SECONDS = 5;

    private static final long ABSENT_MILLIS = 200;

    private static final long SLOW_MILLIS = 50;

    private static final String NAME = "task";

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withInitializer(new ConfigDataApplicationContextInitializer())
            .withConfiguration(AutoConfigurations.of(TaskSchedulingAutoConfiguration.class))
            .withUserConfiguration(BackgroundSchedulingConfiguration.class);

    @Test
    void aFailureDoesNotStopItsNextRuns() throws InterruptedException {
        // given
        CountDownLatch runs = new CountDownLatch(2);
        BackgroundTask failing = new FailingOnceTask(NAME, runs);

        // when
        runner.withBean(NAME, BackgroundTask.class, () -> failing).run(context -> {
            // then
            assertThat(context).hasNotFailed();
            assertThat(runs.await(WAIT_SECONDS, SECONDS)).isTrue();
        });
    }

    @Test
    void aSlowTaskNeverOverlapsItself() throws InterruptedException {
        // given
        SlowTask slow = new SlowTask(NAME, new CountDownLatch(2));

        // when
        runner.withBean(NAME, BackgroundTask.class, () -> slow).run(context -> {
            // then
            assertThat(context).hasNotFailed();
            assertThat(slow.runs.await(WAIT_SECONDS, SECONDS)).isTrue();
            assertThat(slow.maxConcurrent.get()).isEqualTo(1);
        });
    }

    @Test
    void aDisabledTaskIsNotScheduledWhileAnEnabledOneRuns() throws InterruptedException {
        // given
        CountDownLatch disabledRuns = new CountDownLatch(1);
        CountDownLatch enabledRuns = new CountDownLatch(1);
        BackgroundTask disabled = new CountingTask("disabled", disabledRuns);
        BackgroundTask enabled = new CountingTask("enabled", enabledRuns);

        // when
        runner.withPropertyValues("velma.background.tasks.disabled.enabled=false")
                .withBean("disabled", BackgroundTask.class, () -> disabled)
                .withBean("enabled", BackgroundTask.class, () -> enabled)
                .run(context -> {
                    // then
                    assertThat(context).hasNotFailed();
                    assertThat(enabledRuns.await(WAIT_SECONDS, SECONDS)).isTrue();
                    assertThat(disabledRuns.await(ABSENT_MILLIS, MILLISECONDS)).isFalse();
                });
    }

    @Test
    void theGlobalSwitchKeepsEveryTaskOutOfTheSchedule() throws InterruptedException {
        // given
        CountDownLatch runs = new CountDownLatch(1);
        BackgroundTask task = new CountingTask(NAME, runs);

        // when
        runner.withPropertyValues("velma.background.enabled=false")
                .withBean(NAME, BackgroundTask.class, () -> task)
                .run(context -> {
                    // then
                    assertThat(context).hasNotFailed();
                    assertThat(context).doesNotHaveBean(BackgroundSchedulingConfiguration.class);
                    assertThat(runs.await(ABSENT_MILLIS, MILLISECONDS)).isFalse();
                });
    }

    @Test
    void duplicateTaskNamesFailStartup() {
        // given
        BackgroundTask first = new CountingTask("duplicate", new CountDownLatch(1));
        BackgroundTask second = new CountingTask("duplicate", new CountDownLatch(1));

        // when
        runner.withBean("first", BackgroundTask.class, () -> first)
                .withBean("second", BackgroundTask.class, () -> second)
                .run(context -> {
                    // then
                    assertThat(context).hasFailed();
                    Throwable failure = Objects.requireNonNull(context.getStartupFailure());
                    assertThat(failure)
                            .isInstanceOf(IllegalStateException.class)
                            .hasMessage("Background task 'duplicate' is defined more than once.");
                });
    }

    private abstract static class BaseTask implements BackgroundTask {

        private final String name;

        private BaseTask(String name) {
            this.name = name;
        }

        @Override
        public String name() {
            return name;
        }

        @Override
        public Duration period() {
            return PERIOD;
        }
    }

    private static final class CountingTask extends BaseTask {

        private final CountDownLatch runs;

        private CountingTask(String name, CountDownLatch runs) {
            super(name);
            this.runs = runs;
        }

        @Override
        public void run() {
            runs.countDown();
        }
    }

    private static final class FailingOnceTask extends BaseTask {

        private final CountDownLatch runs;

        private final AtomicInteger attempts = new AtomicInteger();

        private FailingOnceTask(String name, CountDownLatch runs) {
            super(name);
            this.runs = runs;
        }

        @Override
        public void run() {
            runs.countDown();
            if (attempts.incrementAndGet() == 1) {
                throw new IllegalStateException("the first run fails");
            }
        }
    }

    private static final class SlowTask extends BaseTask {

        private final CountDownLatch runs;

        private final AtomicInteger active = new AtomicInteger();

        private final AtomicInteger maxConcurrent = new AtomicInteger();

        private SlowTask(String name, CountDownLatch runs) {
            super(name);
            this.runs = runs;
        }

        @Override
        public void run() {
            int current = active.incrementAndGet();
            maxConcurrent.accumulateAndGet(current, Math::max);
            LockSupport.parkNanos(MILLISECONDS.toNanos(SLOW_MILLIS));
            active.decrementAndGet();
            runs.countDown();
        }
    }
}
