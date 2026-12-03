package dev.velma.background;

import java.util.Map;
import org.jspecify.annotations.Nullable;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The switches of the background module (ADR 0010). The global switch comes from application.yml;
 * a task without an entry is enabled.
 */
@ConfigurationProperties(prefix = "velma.background")
public record BackgroundProperties(boolean enabled, Map<String, TaskSettings> tasks) {

    private static final TaskSettings ENABLED = new TaskSettings(true);

    public BackgroundProperties {
        tasks = tasks == null ? Map.of() : Map.copyOf(tasks);
    }

    /** Whether the named task may run; a missing task entry means enabled. */
    public boolean isTaskEnabled(String taskName) {
        return tasks.getOrDefault(taskName, ENABLED).isEnabled();
    }

    /** The per-task switch under {@code velma.background.tasks.<name>.enabled}. */
    public record TaskSettings(@Nullable Boolean enabled) {

        public boolean isEnabled() {
            return !Boolean.FALSE.equals(enabled);
        }
    }
}
