package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.notifications.NotificationMessage;
import dev.velma.notifications.NotificationService;
import dev.velma.tasks.TaskReminder;
import dev.velma.tasks.TaskReminders;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Component;

/** Schedules one reminder delivery of one task; a rejected delivery never stops the run. */
@Slf4j
@Component
@RequiredArgsConstructor
class TaskReminderDeliveries {

    private static final DateTimeFormatter DEADLINE_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final ProfileService profiles;

    private final NotificationService notifications;

    int plan(TaskEntity task, ReminderMoment moment, TaskReminderWindow window) {
        int planned = 0;
        if (!moment.fireAt().isBefore(window.from()) && !moment.fireAt().isAfter(window.to())) {
            planned = schedule(task, moment);
        }
        return planned;
    }

    private int schedule(TaskEntity task, ReminderMoment moment) {
        int scheduled = 0;
        PersonId owner = new PersonId(task.getPersonId());
        NotificationMessage notification = message(task, moment, owner);
        String deduplicationKey = key(task, moment);
        try {
            notifications.schedule(notification, moment.fireAt(), deduplicationKey);
            scheduled = 1;
        } catch (IllegalArgumentException | DataAccessException failure) {
            log.warn("Could not schedule a reminder delivery of task {}.", task.getId(), failure);
        }
        return scheduled;
    }

    private NotificationMessage message(TaskEntity task, ReminderMoment moment, PersonId owner) {
        TaskReminder reminder = moment.reminder();
        int minutes = reminder.minutesBefore();
        ZoneId displayZone = profiles.effectiveZone(owner);
        Duration offset = Duration.ofMinutes(minutes);
        String deadline = moment.fireAt().plus(offset).atZone(displayZone).format(DEADLINE_FORMAT);
        String minutesValue = Integer.toString(minutes);
        Map<String, String> parameters = Map.of(
                "title", task.getTitle(),
                "deadline", deadline,
                "minutes", minutesValue);
        return new NotificationMessage(owner, TaskReminders.MESSAGE_KEY, parameters, "/tasks/" + task.getId());
    }

    private static String key(TaskEntity task, ReminderMoment moment) {
        TaskReminder reminder = moment.reminder();
        int minutes = reminder.minutesBefore();
        return TaskReminders.deliveryKey(task.getId(), moment.occurrence(), minutes);
    }

    /** One reminder of one occurrence and the moment it fires. */
    record ReminderMoment(TaskReminder reminder, LocalDate occurrence, Instant fireAt) {}
}
