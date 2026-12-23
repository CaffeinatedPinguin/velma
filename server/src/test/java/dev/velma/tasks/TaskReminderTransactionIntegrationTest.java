package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;

import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.notifications.NotificationService;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

/** A failing reminder cancellation rolls the task change back in the same transaction. */
class TaskReminderTransactionIntegrationTest extends SecurityIntegrationTest {

    @MockitoBean
    private NotificationService notifications;

    @Test
    void aFailingCancellationRollsTheTaskChangeBack() {
        // given
        Person owner = person("reminder-transaction-" + UUID.randomUUID());
        TaskService tasks = bean(TaskService.class);
        LocalDateTime originalStart = LocalDateTime.of(2025, 7, 2, 10, 0);
        LocalDateTime movedStart = LocalDateTime.of(2025, 7, 2, 11, 0);
        Task created = tasks.create(owner.id(), draft("Pierwotny", originalStart));
        doThrow(new DataAccessResourceFailureException("delivery store is down"))
                .when(notifications)
                .cancelAll(any(PersonId.class), anyString());

        TaskDraft changed = draft("Przejęty", movedStart);

        // when
        assertThatThrownBy(() -> tasks.update(owner.id(), created.id(), changed, null))
                .isInstanceOf(DataAccessResourceFailureException.class);

        // then
        Task unchanged = tasks.get(owner.id(), created.id());
        assertThat(unchanged.title()).isEqualTo("Pierwotny");
        assertThat(unchanged.schedule()).isEqualTo(created.schedule());
        Long reminders = jdbc().sql("select count(*) from task_reminder_offset where task_id = ?")
                .param(created.id())
                .query(Long.class)
                .single();

        assertThat(reminders).isEqualTo(1L);
    }

    private static TaskDraft draft(String title, LocalDateTime startAt) {
        return new TaskDraft(
                title, null, TaskPriority.NONE, null, List.of(), null, null, startAt, null, null, null, List.of(60));
    }
}
