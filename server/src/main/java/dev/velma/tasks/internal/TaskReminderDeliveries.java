package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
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
import java.util.UUID;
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

    private final NotificationService notifications;

    int plan(DeliveryTask task, ZoneId zone, ReminderMoment moment, TaskReminderWindow window) {
        int planned = 0;
        if (!moment.fireAt().isBefore(window.from()) && !moment.fireAt().isAfter(window.to())) {
            planned = schedule(task, zone, moment);
        }

        return planned;
    }

    private int schedule(DeliveryTask task, ZoneId zone, ReminderMoment moment) {
        int scheduled = 0;
        PersonId owner = new PersonId(task.personId());
        NotificationMessage notification = message(task, zone, moment, owner);
        String deduplicationKey = key(task, moment);
        try {
            notifications.schedule(notification, moment.fireAt(), deduplicationKey);
            scheduled = 1;
        } catch (IllegalArgumentException | DataAccessException failure) {
            log.warn("Could not schedule a reminder delivery of task {}.", task.id(), failure);
        }

        return scheduled;
    }

    private NotificationMessage message(DeliveryTask task, ZoneId displayZone, ReminderMoment moment, PersonId owner) {
        TaskReminder reminder = moment.reminder();
        int minutes = reminder.minutesBefore();
        Duration offset = Duration.ofMinutes(minutes);
        String deadline = moment.fireAt().plus(offset).atZone(displayZone).format(DEADLINE_FORMAT);
        String minutesValue = Integer.toString(minutes);
        Map<String, String> parameters = Map.of(
                "title", task.title(),
                "deadline", deadline,
                "minutes", minutesValue);

        return new NotificationMessage(owner, TaskReminders.MESSAGE_KEY, parameters, "/tasks/" + task.id());
    }

    private static String key(DeliveryTask task, ReminderMoment moment) {
        TaskReminder reminder = moment.reminder();
        int minutes = reminder.minutesBefore();

        return TaskReminders.deliveryKey(task.id(), moment.occurrence(), minutes);
    }

    /** The values of one task a delivery needs; the entity never leaves the planner. */
    record DeliveryTask(UUID id, UUID personId, String title) {}

    /** One reminder of one occurrence and the moment it fires. */
    record ReminderMoment(TaskReminder reminder, LocalDate occurrence, Instant fireAt) {}
}
