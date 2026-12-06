package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskReminder;
import dev.velma.tasks.TaskReminders;
import dev.velma.tasks.TaskSchedule;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence and validation steps of the reminder values of one task. */
@Component
@RequiredArgsConstructor
class TaskReminderStore {

    private final TaskReminderRepository reminders;

    /** Replaces the stored values with the validated, sorted input; returns the stored reminders. */
    @Transactional
    List<TaskReminder> replace(PersonId owner, UUID taskId, List<Integer> minutes, TaskSchedule schedule) {
        List<TaskReminder> validated = TaskReminders.validated(owner, minutes, schedule);
        reminders.deleteAllByTaskIdAndPersonId(taskId, owner.value());
        reminders.flush();
        List<TaskReminderEntity> rows = validated.stream()
                .map(reminder -> new TaskReminderEntity(owner, taskId, reminder.minutesBefore()))
                .toList();
        reminders.saveAll(rows);
        return validated;
    }

    List<TaskReminder> of(PersonId owner, UUID taskId) {
        return reminders.findAllByTaskIdAndPersonIdOrderByMinutesBeforeAsc(taskId, owner.value()).stream()
                .map(row -> new TaskReminder(row.getMinutesBefore()))
                .toList();
    }
}
