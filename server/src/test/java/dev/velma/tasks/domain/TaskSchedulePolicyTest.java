package dev.velma.tasks.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.tasks.TaskSchedule;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;

class TaskSchedulePolicyTest {

    private static final ZoneId WARSAW = ZoneId.of("Europe/Warsaw");

    private static final LocalDate DAY = LocalDate.of(2025, 7, 1);

    @Test
    void acceptsNoSchedule() {
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(null, null, null, null, WARSAW));
        // then
        assertThat(created(result)).isEqualTo(new TaskSchedule.None(WARSAW));
    }

    @Test
    void acceptsASingleWholeDay() {
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(DAY, null, null, null, WARSAW));
        // then
        assertThat(created(result)).isEqualTo(new TaskSchedule.AllDay(DAY, null, WARSAW));
    }

    @Test
    void acceptsAWholeDayRange() {
        // given
        LocalDate endDateExclusive = DAY.plusDays(3);
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(DAY, endDateExclusive, null, null, WARSAW));
        // then
        assertThat(created(result)).isEqualTo(new TaskSchedule.AllDay(DAY, endDateExclusive, WARSAW));
    }

    @Test
    void acceptsAPointInTime() {
        // given
        LocalDateTime startAt = LocalDateTime.of(2025, 7, 1, 9, 0);
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(null, null, startAt, null, WARSAW));
        // then
        assertThat(created(result)).isEqualTo(new TaskSchedule.Point(startAt, WARSAW));
    }

    @Test
    void acceptsATimeRangeOnOneDay() {
        // given
        LocalDateTime startAt = LocalDateTime.of(2025, 7, 1, 9, 0);
        LocalDateTime endAt = LocalDateTime.of(2025, 7, 1, 10, 30);
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(null, null, startAt, endAt, WARSAW));
        // then
        assertThat(created(result)).isEqualTo(new TaskSchedule.Span(startAt, endAt, WARSAW));
    }

    @Test
    void acceptsATimeRangeAcrossDays() {
        // given
        LocalDateTime startAt = LocalDateTime.of(2025, 7, 1, 23, 0);
        LocalDateTime endAt = LocalDateTime.of(2025, 7, 2, 1, 0);
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(null, null, startAt, endAt, WARSAW));
        // then
        assertThat(created(result)).isEqualTo(new TaskSchedule.Span(startAt, endAt, WARSAW));
    }

    @Test
    void rejectsDatesMixedWithTimes() {
        // given
        LocalDateTime startAt = LocalDateTime.of(2025, 7, 1, 9, 0);
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(DAY, null, startAt, null, WARSAW));
        // then
        assertThat(violation(result)).isEqualTo(new TaskScheduleViolation(TaskScheduleViolationKind.SHAPE, "startAt"));
    }

    @Test
    void rejectsAnEndDateWithoutAStartDate() {
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(null, DAY, null, null, WARSAW));
        // then
        assertThat(violation(result))
                .isEqualTo(new TaskScheduleViolation(TaskScheduleViolationKind.SHAPE, "endDateExclusive"));
    }

    @Test
    void rejectsAnEndTimeWithoutAStartTime() {
        // when
        TaskScheduleResult result =
                create(new TaskScheduleDraft(null, null, null, LocalDateTime.of(2025, 7, 1, 9, 0), WARSAW));
        // then
        assertThat(violation(result)).isEqualTo(new TaskScheduleViolation(TaskScheduleViolationKind.SHAPE, "endAt"));
    }

    @Test
    void rejectsAWholeDayRangeEndingOnTheStartDate() {
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(DAY, DAY, null, null, WARSAW));
        // then
        assertThat(violation(result))
                .isEqualTo(new TaskScheduleViolation(TaskScheduleViolationKind.RANGE, "endDateExclusive"));
    }

    @Test
    void rejectsAWholeDayRangeEndingBeforeTheStartDate() {
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(DAY, DAY.minusDays(1), null, null, WARSAW));
        // then
        assertThat(violation(result))
                .isEqualTo(new TaskScheduleViolation(TaskScheduleViolationKind.RANGE, "endDateExclusive"));
    }

    @Test
    void rejectsATimeRangeEndingAtTheStart() {
        // given
        LocalDateTime startAt = LocalDateTime.of(2025, 7, 1, 9, 0);
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(null, null, startAt, startAt, WARSAW));
        // then
        assertThat(violation(result)).isEqualTo(new TaskScheduleViolation(TaskScheduleViolationKind.RANGE, "endAt"));
    }

    @Test
    void rejectsATimeRangeEndingBeforeTheStart() {
        // given
        LocalDateTime startAt = LocalDateTime.of(2025, 7, 1, 9, 0);
        LocalDateTime endAt = LocalDateTime.of(2025, 7, 1, 8, 0);
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(null, null, startAt, endAt, WARSAW));
        // then
        assertThat(violation(result)).isEqualTo(new TaskScheduleViolation(TaskScheduleViolationKind.RANGE, "endAt"));
    }

    @Test
    void rejectsAPointInTheSpringGap() {
        // given
        LocalDateTime startAt = LocalDateTime.of(2025, 3, 30, 2, 30);
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(null, null, startAt, null, WARSAW));
        // then
        assertThat(violation(result)).isEqualTo(new TaskScheduleViolation(TaskScheduleViolationKind.SHAPE, "startAt"));
    }

    @Test
    void rejectsAnEndInTheSpringGap() {
        // given
        LocalDateTime startAt = LocalDateTime.of(2025, 3, 30, 1, 30);
        LocalDateTime endAt = LocalDateTime.of(2025, 3, 30, 2, 30);
        // when
        TaskScheduleResult result = create(new TaskScheduleDraft(null, null, startAt, endAt, WARSAW));
        // then
        assertThat(violation(result)).isEqualTo(new TaskScheduleViolation(TaskScheduleViolationKind.SHAPE, "endAt"));
    }

    @Test
    void acceptsAPointInTheAutumnOverlap() {
        // when
        TaskScheduleResult result =
                create(new TaskScheduleDraft(null, null, LocalDateTime.of(2025, 10, 26, 2, 30), null, WARSAW));
        // then
        assertThat(result).isInstanceOf(TaskScheduleResult.Created.class);
    }

    @Test
    void theConstructorRejectsAnInvalidRange() {
        // when / then
        assertThatThrownBy(() -> new TaskSchedule.AllDay(DAY, DAY, WARSAW))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    @SuppressWarnings("NullAway")
    void theAllDayConstructorRejectsANullStartDate() {
        // when / then
        assertThatThrownBy(() -> new TaskSchedule.AllDay(null, null, WARSAW)).isInstanceOf(NullPointerException.class);
    }

    @Test
    @SuppressWarnings("NullAway")
    void thePointConstructorRejectsANullStartAt() {
        // when / then
        assertThatThrownBy(() -> new TaskSchedule.Point(null, WARSAW)).isInstanceOf(NullPointerException.class);
    }

    @Test
    @SuppressWarnings("NullAway")
    void theSpanConstructorRejectsANullStartAt() {
        // when / then
        assertThatThrownBy(() -> new TaskSchedule.Span(null, LocalDateTime.of(2025, 7, 1, 10, 0), WARSAW))
                .isInstanceOf(NullPointerException.class);
    }

    @Test
    @SuppressWarnings("NullAway")
    void theSpanConstructorRejectsANullEndAt() {
        // when / then
        assertThatThrownBy(() -> new TaskSchedule.Span(LocalDateTime.of(2025, 7, 1, 9, 0), null, WARSAW))
                .isInstanceOf(NullPointerException.class);
    }

    @Test
    void thePointConstructorAcceptsAStoredTimeInTheSpringGap() {
        // given: a value valid when it was stored, now in the gap after a zone rules change
        LocalDateTime startAt = LocalDateTime.of(2025, 3, 30, 2, 30);
        // when
        TaskSchedule.Point point = new TaskSchedule.Point(startAt, WARSAW);
        // then
        assertThat(point.startAt()).isEqualTo(startAt);
    }

    @Test
    void theSpanConstructorAcceptsAStoredRangeInTheSpringGap() {
        // given: a stored range whose start is now in the gap
        LocalDateTime startAt = LocalDateTime.of(2025, 3, 30, 2, 30);
        LocalDateTime endAt = LocalDateTime.of(2025, 3, 30, 3, 0);
        // when
        TaskSchedule.Span span = new TaskSchedule.Span(startAt, endAt, WARSAW);
        // then
        assertThat(span.endAt()).isEqualTo(endAt);
    }

    private static TaskScheduleResult create(TaskScheduleDraft draft) {
        return TaskSchedulePolicy.create(draft);
    }

    private static TaskSchedule created(TaskScheduleResult result) {
        assertThat(result).isInstanceOf(TaskScheduleResult.Created.class);
        return ((TaskScheduleResult.Created) result).schedule();
    }

    private static TaskScheduleViolation violation(TaskScheduleResult result) {
        assertThat(result).isInstanceOf(TaskScheduleResult.Rejected.class);
        return ((TaskScheduleResult.Rejected) result).violation();
    }
}
