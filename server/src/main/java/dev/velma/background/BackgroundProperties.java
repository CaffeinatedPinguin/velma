package dev.velma.background;

import java.util.Map;
import org.jspecify.annotations.Nullable;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The per-task switches of the background module (ADR 0010). The global switch is a Spring Boot
 * condition on the scheduling configuration, so it does not appear here; a task without an entry is
 * enabled.
 */
@ConfigurationProperties(prefix = "velma.background")
public record BackgroundProperties(Map<String, TaskSettings> tasks) {

    public BackgroundProperties {
        tasks = tasks == null ? Map.of() : Map.copyOf(tasks);
    }

    /** Whether the named task may run; a missing task entry means enabled. */
    public boolean isTaskEnabled(String taskName) {
        TaskSettings task = tasks.get(taskName);
        return task == null || task.isEnabled();
    }

    /** The per-task switch under {@code velma.background.tasks.<name>.enabled}. */
    public record TaskSettings(@Nullable Boolean enabled) {

        public boolean isEnabled() {
            return !Boolean.FALSE.equals(enabled);
        }
    }
}
