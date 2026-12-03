package dev.velma.background.internal;

import dev.velma.background.BackgroundProperties;
import dev.velma.background.BackgroundTask;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.SchedulingConfigurer;
import org.springframework.scheduling.config.ScheduledTaskRegistrar;

/**
 * Registers every enabled {@link BackgroundTask} on the scheduler that Spring Boot auto-configures
 * (ADR 0002, ADR 0010). The global switch removes this configuration, so no scheduler starts; the
 * per-task switch keeps a task out of the schedule.
 */
@Configuration(proxyBeanMethods = false)
@EnableScheduling
@EnableConfigurationProperties(BackgroundProperties.class)
@ConditionalOnProperty(prefix = "velma.background", name = "enabled", havingValue = "true", matchIfMissing = true)
@RequiredArgsConstructor
class BackgroundSchedulingConfiguration implements SchedulingConfigurer {

    private final BackgroundProperties properties;

    private final List<BackgroundTask> tasks;

    @Override
    public void configureTasks(ScheduledTaskRegistrar registrar) {
        requireUniqueNames();
        for (BackgroundTask task : tasks) {
            if (properties.isTaskEnabled(task.name())) {
                registrar.addFixedDelayTask(task::run, task.period());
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
