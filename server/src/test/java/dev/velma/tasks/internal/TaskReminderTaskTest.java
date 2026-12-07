package dev.velma.tasks.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import dev.velma.tasks.TaskReminderProperties;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;

/** A routine reminder run stays off INFO; only planned or skipped work is logged there. */
class TaskReminderTaskTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2025-07-01T00:00:00Z"), ZoneOffset.UTC);

    private static final UUID TASK = UUID.randomUUID();

    private static final UUID BROKEN = UUID.randomUUID();

    @Test
    void keepsARoutineRunOffInfo() {
        // given
        TaskReminderTask task = task(List.of(), mock(TaskReminderPlanner.class));
        Logger logger = logger();
        Level previous = logger.getLevel();
        ListAppender<ILoggingEvent> appender = attach(logger, Level.DEBUG);

        try {
            // when
            task.run();
        } finally {
            logger.detachAppender(appender);
            logger.setLevel(previous);
        }

        // then
        assertThat(appender.list).hasSize(1);
        ILoggingEvent event = appender.list.getFirst();
        assertThat(event.getLevel()).isEqualTo(Level.DEBUG);
        assertThat(event.getFormattedMessage()).contains("Scheduled 0 task reminder delivery attempts.");
    }

    @Test
    void logsPlannedAttemptsAndSkippedTasksAtInfo() {
        // given
        TaskReminderPlanner planner = mock(TaskReminderPlanner.class);
        doReturn(2).when(planner).plan(eq(TASK), any());
        doThrow(new IllegalArgumentException("no anchor")).when(planner).plan(eq(BROKEN), any());
        TaskReminderTask task = task(List.of(TASK, BROKEN), planner);
        Logger logger = logger();
        Level previous = logger.getLevel();
        ListAppender<ILoggingEvent> appender = attach(logger, Level.INFO);

        try {
            // when
            task.run();
        } finally {
            logger.detachAppender(appender);
            logger.setLevel(previous);
        }

        // then
        List<ILoggingEvent> infos = appender.list.stream()
                .filter(event -> event.getLevel() == Level.INFO)
                .toList();
        assertThat(infos).hasSize(1);
        ILoggingEvent event = infos.getFirst();
        assertThat(event.getFormattedMessage()).contains("Scheduled 2 task reminder delivery attempts. Skipped 1");
        boolean skipLogged = appender.list.stream()
                .anyMatch(line -> line.getLevel() == Level.WARN
                        && line.getFormattedMessage().contains(BROKEN.toString()));
        assertThat(skipLogged).isTrue();
    }

    private static ListAppender<ILoggingEvent> attach(Logger logger, Level level) {
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        logger.addAppender(appender);
        logger.setLevel(level);
        return appender;
    }

    private static Logger logger() {
        return (Logger) LoggerFactory.getLogger(TaskReminderTask.class);
    }

    private static TaskReminderTask task(List<UUID> candidates, TaskReminderPlanner planner) {
        TaskRepository tasks = mock(TaskRepository.class);
        doReturn(candidates).when(tasks).findOpenWithReminderIds(any(PageRequest.class));
        return new TaskReminderTask(tasks, planner, properties(), CLOCK);
    }

    private static TaskReminderProperties properties() {
        return new TaskReminderProperties(
                Duration.ofMinutes(1), Duration.ofHours(1), Duration.ofDays(30), Duration.ofDays(30), 10);
    }
}
