package dev.velma.background.internal;

import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.background.BackgroundProperties;
import dev.velma.background.BackgroundTask;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.task.TaskSchedulingAutoConfiguration;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.scheduling.config.IntervalTask;
import org.springframework.scheduling.config.ScheduledTaskRegistrar;

class BackgroundSchedulingTest {

    private static final Duration PERIOD = Duration.ofSeconds(3);

    private static final Duration OTHER_PERIOD = Duration.ofSeconds(7);

    private static final long WAIT_SECONDS = 5;

    @Test
    void registersEveryEnabledTaskWithItsPeriod() {
        // given
        BackgroundProperties properties = new BackgroundProperties(true, Map.of());
        // when
        ScheduledTaskRegistrar registrar =
                configure(properties, new TestTask("first", PERIOD), new TestTask("second", OTHER_PERIOD));

        // then
        assertThat(registrar.getFixedDelayTaskList())
                .extracting(IntervalTask::getIntervalDuration)
                .containsExactlyInAnyOrder(PERIOD, OTHER_PERIOD);
    }

    @Test
    void aDisabledTaskIsNotRegistered() {
        // given
        BackgroundProperties properties =
                new BackgroundProperties(true, Map.of("disabled", new BackgroundProperties.TaskSettings(false)));

        // when
        ScheduledTaskRegistrar registrar =
                configure(properties, new TestTask("disabled", PERIOD), new TestTask("enabled", OTHER_PERIOD));

        // then
        assertThat(registrar.getFixedDelayTaskList())
                .singleElement()
                .extracting(IntervalTask::getIntervalDuration)
                .isEqualTo(OTHER_PERIOD);
    }

    @Test
    void theGlobalSwitchKeepsEveryTaskOutOfTheSchedule() {
        // given
        BackgroundProperties properties = new BackgroundProperties(false, Map.of());
        // when
        ScheduledTaskRegistrar registrar = configure(properties, new TestTask("task", PERIOD));
        // then
        assertThat(registrar.getFixedDelayTaskList()).isEmpty();
    }

    @Test
    void duplicateTaskNamesAreRejected() {
        // given
        BackgroundSchedulingConfiguration configuration = new BackgroundSchedulingConfiguration(
                new BackgroundProperties(true, Map.of()),
                List.of(new TestTask("duplicate", PERIOD), new TestTask("duplicate", OTHER_PERIOD)));

        ScheduledTaskRegistrar registrar = new ScheduledTaskRegistrar();
        // when
        // then
        assertThatThrownBy(() -> configuration.configureTasks(registrar))
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("Background task 'duplicate' is defined more than once.");
    }

    @Test
    void theProductionConfigurationSchedulesATask() throws InterruptedException {
        // given
        CountDownLatch runs = new CountDownLatch(1);
        BackgroundTask task = new TestTask("task", PERIOD, runs::countDown);
        // when
        new ApplicationContextRunner()
                .withInitializer(new ConfigDataApplicationContextInitializer())
                .withConfiguration(AutoConfigurations.of(TaskSchedulingAutoConfiguration.class))
                .withUserConfiguration(BackgroundSchedulingConfiguration.class)
                .withBean("task", BackgroundTask.class, () -> task)
                .run(context -> {
                    // then
                    assertThat(context).hasNotFailed();
                    assertThat(runs.await(WAIT_SECONDS, SECONDS)).isTrue();
                });
    }

    private static ScheduledTaskRegistrar configure(BackgroundProperties properties, BackgroundTask... tasks) {
        ScheduledTaskRegistrar registrar = new ScheduledTaskRegistrar();
        new BackgroundSchedulingConfiguration(properties, List.of(tasks)).configureTasks(registrar);

        return registrar;
    }

    private record TestTask(String name, Duration period, Runnable body) implements BackgroundTask {

        private TestTask(String name, Duration period) {
            this(name, period, () -> {});
        }

        @Override
        public void run() {
            body.run();
        }
    }
}
