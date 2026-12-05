package dev.velma.tasks.domain;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.tasks.TaskSchedule;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;

class TaskStatePolicyTest {

    private static final ZoneId WARSAW = ZoneId.of("Europe/Warsaw");

    private static final LocalDate DAY = LocalDate.of(2025, 7, 1);

    @Test
    void aSingleWholeDayIsDueAtTheNextMidnight() {
        // when
        TaskSchedule schedule = schedule(new TaskScheduleDraft(DAY, null, null, null, WARSAW));
        // then
        assertThat(schedule.deadline()).contains(Instant.parse("2025-07-01T22:00:00Z"));
    }

    @Test
    void aWholeDayRangeIsDueAtTheExclusiveEndMidnight() {
        // given
        LocalDate endDateExclusive = DAY.plusDays(3);
        // when
        TaskSchedule schedule = schedule(new TaskScheduleDraft(DAY, endDateExclusive, null, null, WARSAW));
        // then
        assertThat(schedule.deadline()).contains(Instant.parse("2025-07-03T22:00:00Z"));
    }

    @Test
    void aPointIsDueAtItsStart() {
        // given
        LocalDateTime startAt = LocalDateTime.of(2025, 7, 1, 9, 0);
        // when
        TaskSchedule schedule = schedule(new TaskScheduleDraft(null, null, startAt, null, WARSAW));
        // then
        assertThat(schedule.deadline()).contains(Instant.parse("2025-07-01T07:00:00Z"));
    }

    @Test
    void aTimeRangeIsDueAtItsEnd() {
        // given
        LocalDateTime startAt = LocalDateTime.of(2025, 7, 1, 9, 0);
        LocalDateTime endAt = LocalDateTime.of(2025, 7, 1, 10, 30);
        // when
        TaskSchedule schedule = schedule(new TaskScheduleDraft(null, null, startAt, endAt, WARSAW));
        // then
        assertThat(schedule.deadline()).contains(Instant.parse("2025-07-01T08:30:00Z"));
    }

    @Test
    void aStoredPointInTheSpringGapIsDueByTheJdkShift() {
        // when: a stored local time that the current zone rules place in the spring gap
        TaskSchedule schedule = new TaskSchedule.Point(LocalDateTime.of(2025, 3, 30, 2, 30), WARSAW);
        // then: LocalDateTime.atZone moves 02:30 forward by the gap to 03:30+02:00
        assertThat(schedule.deadline()).contains(Instant.parse("2025-03-30T01:30:00Z"));
    }

    @Test
    void aStoredSpanInTheSpringGapIsDueAtItsResolvedEnd() {
        // when: after the shift the start (03:30+02:00) is later than the end (03:00+02:00)
        TaskSchedule schedule = new TaskSchedule.Span(
                LocalDateTime.of(2025, 3, 30, 2, 30), LocalDateTime.of(2025, 3, 30, 3, 0), WARSAW);
        // then: the deadline is still computed from the stored end
        assertThat(schedule.deadline()).contains(Instant.parse("2025-03-30T01:00:00Z"));
    }

    @Test
    void aWholeDayInAZoneWhoseMidnightFallsInTheGapIsDueAtTheJdkStartOfDay() {
        // given: Chile moves the clock forward at midnight on 2025-09-07, so 00:00 does not exist
        ZoneId santiago = ZoneId.of("America/Santiago");
        // when
        TaskSchedule schedule = schedule(new TaskScheduleDraft(LocalDate.of(2025, 9, 6), null, null, null, santiago));
        // then: atStartOfDay returns the earliest valid time, 01:00-03:00
        assertThat(schedule.deadline()).contains(Instant.parse("2025-09-07T04:00:00Z"));
    }

    @Test
    void aTaskWithoutAScheduleHasNoDeadline() {
        // when
        TaskSchedule schedule = schedule(new TaskScheduleDraft(null, null, null, null, WARSAW));
        // then
        assertThat(schedule.deadline()).isEmpty();
    }

    @Test
    void aTaskIsOverdueAtItsDeadline() {
        // given
        TaskSchedule schedule = pointSchedule();
        Instant deadline = schedule.deadline().orElseThrow();
        // when
        boolean overdue = TaskStatePolicy.isOverdue(schedule, false, false, deadline);
        // then
        assertThat(overdue).isTrue();
    }

    @Test
    void aTaskIsOverdueAfterItsDeadline() {
        // given
        TaskSchedule schedule = pointSchedule();
        Instant afterDeadline = schedule.deadline().orElseThrow().plusSeconds(1);
        // when
        boolean overdue = TaskStatePolicy.isOverdue(schedule, false, false, afterDeadline);
        // then
        assertThat(overdue).isTrue();
    }

    @Test
    void aTaskIsNotOverdueJustBeforeItsDeadline() {
        // given
        TaskSchedule schedule = pointSchedule();
        Instant beforeDeadline = schedule.deadline().orElseThrow().minusNanos(1);
        // when
        boolean overdue = TaskStatePolicy.isOverdue(schedule, false, false, beforeDeadline);
        // then
        assertThat(overdue).isFalse();
    }

    @Test
    void aCompletedTaskIsNeverOverdue() {
        // given
        TaskSchedule schedule = pointSchedule();
        Instant afterDeadline = schedule.deadline().orElseThrow().plusSeconds(1);
        // when
        boolean overdue = TaskStatePolicy.isOverdue(schedule, true, false, afterDeadline);
        // then
        assertThat(overdue).isFalse();
    }

    @Test
    void anArchivedTaskIsNeverOverdue() {
        // given
        TaskSchedule schedule = pointSchedule();
        Instant afterDeadline = schedule.deadline().orElseThrow().plusSeconds(1);
        // when
        boolean overdue = TaskStatePolicy.isOverdue(schedule, false, true, afterDeadline);
        // then
        assertThat(overdue).isFalse();
    }

    @Test
    void aTaskWithoutAScheduleIsNeverOverdue() {
        // given
        TaskSchedule schedule = schedule(new TaskScheduleDraft(null, null, null, null, WARSAW));
        // when
        boolean overdue = TaskStatePolicy.isOverdue(schedule, false, false, Instant.parse("2030-01-01T00:00:00Z"));
        // then
        assertThat(overdue).isFalse();
    }

    private static TaskSchedule pointSchedule() {
        return schedule(new TaskScheduleDraft(null, null, LocalDateTime.of(2025, 7, 1, 9, 0), null, WARSAW));
    }

    private static TaskSchedule schedule(TaskScheduleDraft draft) {
        TaskScheduleResult result = TaskSchedulePolicy.create(draft);
        assertThat(result).isInstanceOf(TaskScheduleResult.Created.class);
        return ((TaskScheduleResult.Created) result).schedule();
    }
}
