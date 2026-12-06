package dev.velma.tasks.internal;

import dev.velma.background.BackgroundTask;
import dev.velma.tasks.TaskReminderProperties;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

/**
 * The reminder run: reads open, unarchived tasks with reminders page by page and lets the planner
 * schedule their deliveries. The client is the owner of each task, and the run itself has no person
 * context. The generation window comes from the operator settings.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class TaskReminderTask implements BackgroundTask {

    private static final String NAME = "task-reminders";

    private final TaskRepository tasks;

    private final TaskReminderPlanner planner;

    private final TaskReminderProperties properties;

    private final Clock clock;

    @Override
    public String name() {
        return NAME;
    }

    @Override
    public Duration period() {
        return properties.period();
    }

    @Override
    public void run() {
        Instant now = clock.instant();
        Instant from = now.minus(properties.pastWindow());
        Instant to = now.plus(properties.futureWindow());
        TaskReminderWindow window = new TaskReminderWindow(from, to);
        int planned = 0;
        int skipped = 0;
        int pageNumber = 0;
        List<TaskEntity> page;
        do {
            PageRequest pageRequest = PageRequest.of(pageNumber, properties.batchSize());
            page = tasks.findOpenWithReminders(pageRequest);
            TaskReminderPlanner.Plan plan = planner.plan(page, window);
            planned += plan.planned();
            skipped += plan.skipped();
            pageNumber++;
        } while (page.size() == properties.batchSize());
        log.info(
                "Scheduled {} task reminder deliveries. Skipped {} tasks with unreadable reminders.", planned, skipped);
    }
}
