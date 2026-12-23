package dev.velma.tasks.internal;

import dev.velma.background.BackgroundTask;
import dev.velma.tasks.TaskReminderProperties;
import java.time.Clock;
import java.time.DateTimeException;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

/**
 * The reminder run: reads the ids of open, unarchived tasks with reminders page by page and lets the
 * planner plan each task in its own locking transaction. The candidate page only chooses the ids; a
 * task that changed state meanwhile is read again under the lock. The client is the owner of each
 * task, and the run itself has no person context. The generation window comes from the operator
 * settings.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class TaskReminderTask implements BackgroundTask {

    private static final String NAME = "task-reminders";

    private static final String SUMMARY =
            "Scheduled {} task reminder delivery attempts. Skipped {} tasks with unreadable reminders. Scanned {} tasks.";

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
        int attempts = 0;
        int skipped = 0;
        int scanned = 0;
        int pageNumber = 0;
        List<UUID> page;
        do {
            PageRequest pageRequest = PageRequest.of(pageNumber, properties.batchSize());
            page = tasks.findOpenWithReminderIds(pageRequest);
            scanned += page.size();
            for (UUID taskId : page) {
                try {
                    attempts += planner.plan(taskId, window);
                } catch (IllegalArgumentException | DateTimeException failure) {
                    skipped++;
                    log.warn("Skipped the reminders of task {}.", taskId, failure);
                }
            }

            pageNumber++;
        } while (page.size() == properties.batchSize());
        if (attempts > 0 || skipped > 0) {
            log.info(SUMMARY, attempts, skipped, scanned);
        } else {
            log.debug(SUMMARY, attempts, skipped, scanned);
        }
    }
}
