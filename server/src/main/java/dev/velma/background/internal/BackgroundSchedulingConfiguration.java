package dev.velma.background.internal;

import dev.velma.background.BackgroundProperties;
import dev.velma.background.BackgroundTask;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.SchedulingConfigurer;
import org.springframework.scheduling.config.ScheduledTaskRegistrar;

/**
 * Registers every enabled {@link BackgroundTask} on the scheduler that Spring Boot auto-configures
 * (ADR 0002, ADR 0010). The global switch registers no task; the per-task switch keeps a task out
 * of the schedule.
 */
@Slf4j
@Configuration(proxyBeanMethods = false)
@EnableScheduling
@EnableConfigurationProperties(BackgroundProperties.class)
@RequiredArgsConstructor
class BackgroundSchedulingConfiguration implements SchedulingConfigurer {

    private final BackgroundProperties properties;

    private final List<BackgroundTask> tasks;

    @Override
    public void configureTasks(ScheduledTaskRegistrar registrar) {
        requireUniqueNames();
        if (!properties.enabled()) {
            log.info("The background module is disabled (velma.background.enabled=false); no task is registered.");
            return;
        }

        for (BackgroundTask task : tasks) {
            register(registrar, task);
        }
    }

    private void register(ScheduledTaskRegistrar registrar, BackgroundTask task) {
        if (!properties.isTaskEnabled(task.name())) {
            log.info(
                    "Background task '{}' is disabled (velma.background.tasks.{}.enabled=false).",
                    task.name(),
                    task.name());

            return;
        }

        registrar.addFixedDelayTask(() -> run(task), task.period());
        log.info("Background task '{}' registered with period {}.", task.name(), task.period());
    }

    private void run(BackgroundTask task) {
        log.debug("Background task '{}' started.", task.name());
        boolean succeeded = false;
        try {
            task.run();
            succeeded = true;
        } finally {
            if (succeeded) {
                log.debug("Background task '{}' finished.", task.name());
            } else {
                // The scheduler logs the exception itself; logging it here would repeat the stack trace.
                log.error("Background task '{}' failed; the scheduler logs the cause.", task.name());
            }
        }
    }

    private void requireUniqueNames() {
        Set<String> names = new HashSet<>();
        for (BackgroundTask task : tasks) {
            if (!names.add(task.name())) {
                throw new IllegalStateException("Background task '" + task.name() + "' is defined more than once.");
            }
        }
    }
}
