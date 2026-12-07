package dev.velma.tasks.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import dev.velma.identity.Person;
import dev.velma.tasks.Task;
import dev.velma.tasks.TaskDraft;
import dev.velma.tasks.TaskPriority;
import dev.velma.tasks.TaskReminderProperties;
import dev.velma.tasks.TaskReminders;
import dev.velma.tasks.TaskService;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.lang.reflect.InvocationTargetException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

/**
 * The planner reads the effective zone once per task, plans an unchanged task in its own lock, and a
 * task whose state changed after the candidate page is read again under the row lock.
 */
class TaskReminderPlannerIntegrationTest extends SecurityIntegrationTest {

    private static final Instant FROM = Instant.parse("2025-07-01T00:00:00Z");

    private static final Instant TO = Instant.parse("2025-08-01T00:00:00Z");

    private static final LocalDate DEADLINE_DAY = LocalDate.of(2025, 7, 2);

    private static final int WAIT_SECONDS = 30;

    @AfterEach
    void clearClock() {
        clock().clearPin();
    }

    @Test
    void readsTheZoneOfAPersonOncePerTask() {
        // given
        Person owner = person("planner-" + UUID.randomUUID());
        LocalDateTime firstStart = LocalDateTime.of(2025, 7, 2, 10, 0);
        LocalDateTime secondStart = LocalDateTime.of(2025, 7, 3, 10, 0);
        Task first = bean(TaskService.class).create(owner.id(), draft("Pierwsze", firstStart));
        Task second = bean(TaskService.class).create(owner.id(), draft("Drugie", secondStart));
        QueryCountingDataSource counting = countingDataSource();
        counting.reset();

        // when
        TaskReminderPlanner planner = bean(TaskReminderPlanner.class);
        TaskReminderWindow window = new TaskReminderWindow(FROM, TO);
        int firstPlanned = planner.plan(first.id(), window);
        int secondPlanned = planner.plan(second.id(), window);

        // then
        assertThat(firstPlanned + secondPlanned).isEqualTo(4);
        assertThat(counting.selectCount("person")).isEqualTo(2);
    }

    @Test
    void aCompletionCommittedAfterTheCandidatePageLeavesNoDelivery() {
        // given
        Person owner = person("planner-race-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        TaskDraft pointDraft = draft("Punkt", LocalDateTime.of(2025, 7, 2, 10, 0));
        Task task = bean(TaskService.class).create(owner.id(), pointDraft);
        UUID taskId = task.id();
        CountDownLatch candidatesSelected = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        TaskReminderTask reminderRun = pausingRun(taskId, candidatesSelected, release);
        ExecutorService executor = Executors.newSingleThreadExecutor();

        try {
            // when
            Future<?> run = executor.submit(reminderRun::run);
            assertThat(candidatesSelected.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            bean(TaskService.class).complete(owner.id(), taskId);
            release.countDown();
            run.get(WAIT_SECONDS, TimeUnit.SECONDS);
        } catch (Exception failure) {
            throw new IllegalStateException(failure);
        } finally {
            executor.shutdownNow();
        }

        // then
        assertThat(deliveryCount(taskId)).isZero();
    }

    @Test
    void aScheduleChangeCommittedAfterTheCandidatePagePlansTheNewTime() {
        // given
        Person owner = person("planner-race-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        TaskDraft pointDraft = draft("Punkt", LocalDateTime.of(2025, 7, 2, 10, 0), List.of(60));
        Task task = bean(TaskService.class).create(owner.id(), pointDraft);
        UUID taskId = task.id();
        TaskDraft movedDraft = draft("Punkt", LocalDateTime.of(2025, 7, 2, 11, 0), List.of(60));
        CountDownLatch candidatesSelected = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        TaskReminderTask reminderRun = pausingRun(taskId, candidatesSelected, release);
        ExecutorService executor = Executors.newSingleThreadExecutor();

        try {
            // when
            Future<?> run = executor.submit(reminderRun::run);
            assertThat(candidatesSelected.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            bean(TaskService.class).update(owner.id(), taskId, movedDraft, null);
            release.countDown();
            run.get(WAIT_SECONDS, TimeUnit.SECONDS);
        } catch (Exception failure) {
            throw new IllegalStateException(failure);
        } finally {
            executor.shutdownNow();
        }

        // then
        String key = TaskReminders.deliveryKey(taskId, DEADLINE_DAY, 60);
        assertThat(deliveryCount(taskId)).isEqualTo(1);
        assertThat(fireAt(key)).isEqualTo(Instant.parse("2025-07-02T08:00:00Z"));
    }

    /**
     * A reminder run whose candidate page pauses after it selected the task; every other repository
     * call delegates to the real bean, so the planner still locks the task row.
     */
    private TaskReminderTask pausingRun(UUID candidate, CountDownLatch selected, CountDownLatch release) {
        TaskRepository real = bean(TaskRepository.class);
        TaskRepository pausing = mock(TaskRepository.class, invocation -> {
            String methodName = invocation.getMethod().getName();
            if ("findOpenWithReminderIds".equals(methodName)) {
                selected.countDown();
                if (!release.await(WAIT_SECONDS, TimeUnit.SECONDS)) {
                    throw new IllegalStateException("The reminder run was not released.");
                }
                return List.of(candidate);
            }
            try {
                return invocation.getMethod().invoke(real, invocation.getArguments());
            } catch (InvocationTargetException failure) {
                throw failure.getCause();
            }
        });
        TaskReminderPlanner planner = bean(TaskReminderPlanner.class);
        TaskReminderProperties properties = bean(TaskReminderProperties.class);
        TestClock clock = bean(TestClock.class);
        return new TaskReminderTask(pausing, planner, properties, clock);
    }

    private QueryCountingDataSource countingDataSource() {
        return (QueryCountingDataSource) applicationContext().getBean("dataSource");
    }

    private TestClock clock() {
        return bean(TestClock.class);
    }

    private long deliveryCount(UUID taskId) {
        return jdbc().sql("select count(*) from notification_delivery where deduplication_key like ?")
                .param("TASK:" + taskId + ":%")
                .query(Long.class)
                .single();
    }

    private Instant fireAt(String key) {
        OffsetDateTime fireAt = jdbc().sql("select fire_at from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(OffsetDateTime.class)
                .single();
        return fireAt.toInstant();
    }

    private static TaskDraft draft(String title, LocalDateTime startAt) {
        return draft(title, startAt, List.of(60, 120));
    }

    private static TaskDraft draft(String title, LocalDateTime startAt, List<Integer> reminders) {
        return new TaskDraft(
                title, null, TaskPriority.NONE, null, List.of(), null, null, startAt, null, null, null, reminders);
    }
}
