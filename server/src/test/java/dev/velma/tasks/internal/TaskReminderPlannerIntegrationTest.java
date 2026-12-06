package dev.velma.tasks.internal;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import dev.velma.tasks.Task;
import dev.velma.tasks.TaskDraft;
import dev.velma.tasks.TaskPriority;
import dev.velma.tasks.TaskService;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** One page of the reminder planner reads the effective zone once per person, not once per moment. */
class TaskReminderPlannerIntegrationTest extends SecurityIntegrationTest {

    private static final Instant FROM = Instant.parse("2025-07-01T00:00:00Z");

    private static final Instant TO = Instant.parse("2025-08-01T00:00:00Z");

    @Test
    void readsTheZoneOfAPersonOncePerPage() {
        // given
        Person owner = person("planner-" + UUID.randomUUID());
        TaskService tasks = bean(TaskService.class);
        LocalDateTime firstStart = LocalDateTime.of(2025, 7, 2, 10, 0);
        LocalDateTime secondStart = LocalDateTime.of(2025, 7, 3, 10, 0);
        Task first = tasks.create(owner.id(), draft("Pierwsze", firstStart));
        Task second = tasks.create(owner.id(), draft("Drugie", secondStart));
        List<UUID> ids = List.of(first.id(), second.id());
        List<TaskEntity> page = bean(TaskRepository.class).findAllById(ids);
        QueryCountingDataSource counting = countingDataSource();
        counting.reset();

        // when
        TaskReminderPlanner.Plan plan = bean(TaskReminderPlanner.class).plan(page, new TaskReminderWindow(FROM, TO));

        // then
        assertThat(plan.planned()).isEqualTo(4);
        assertThat(counting.selectCount("person")).isEqualTo(1);
    }

    private QueryCountingDataSource countingDataSource() {
        return (QueryCountingDataSource) applicationContext().getBean("dataSource");
    }

    private static TaskDraft draft(String title, LocalDateTime startAt) {
        return new TaskDraft(
                title,
                null,
                TaskPriority.NONE,
                null,
                List.of(),
                null,
                null,
                startAt,
                null,
                null,
                null,
                List.of(60, 120));
    }
}
