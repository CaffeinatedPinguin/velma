package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

import dev.velma.web.ApiException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;

class TaskScheduleTest {

    private static final ZoneId WARSAW = ZoneId.of("Europe/Warsaw");

    private static final LocalDate DAY = LocalDate.of(2025, 7, 1);

    private static final LocalDateTime START = LocalDateTime.of(2025, 7, 1, 9, 0);

    private static final LocalDateTime END = LocalDateTime.of(2025, 7, 1, 10, 30);

    @Test
    void createsEveryShape() {
        // given
        LocalDate endDateExclusive = DAY.plusDays(3);
        LocalDateTime lateStart = LocalDateTime.of(2025, 7, 1, 23, 0);
        LocalDateTime earlyEnd = LocalDateTime.of(2025, 7, 2, 1, 0);
        // when
        TaskSchedule none = create(null, null, null, null);
        TaskSchedule singleDay = create(DAY, null, null, null);
        TaskSchedule dayRange = create(DAY, endDateExclusive, null, null);
        TaskSchedule point = create(null, null, START, null);
        TaskSchedule span = create(null, null, START, END);
        TaskSchedule acrossDays = create(null, null, lateStart, earlyEnd);
        // then
        assertThat(none).isEqualTo(new TaskSchedule.None(WARSAW));
        assertThat(singleDay).isEqualTo(new TaskSchedule.AllDay(DAY, null, WARSAW));
        assertThat(dayRange).isEqualTo(new TaskSchedule.AllDay(DAY, endDateExclusive, WARSAW));
        assertThat(point).isEqualTo(new TaskSchedule.Point(START, WARSAW));
        assertThat(span).isEqualTo(new TaskSchedule.Span(START, END, WARSAW));
        assertThat(acrossDays).isEqualTo(new TaskSchedule.Span(lateStart, earlyEnd, WARSAW));
    }

    @Test
    void rejectsDatesMixedWithTimes() {
        // when
        ApiException exception = rejected(new TaskSchedule.Fields(DAY, null, START, null));
        // then
        assertKind(exception, TaskError.INVALID_SCHEDULE, "/startAt");
    }

    @Test
    void rejectsTimesMixedWithDates() {
        // when
        ApiException exception = rejected(new TaskSchedule.Fields(DAY, null, null, END));
        // then
        assertKind(exception, TaskError.INVALID_SCHEDULE, "/endAt");
    }

    @Test
    void rejectsAnEndDateWithoutAStartDate() {
        // when
        ApiException exception = rejected(new TaskSchedule.Fields(null, DAY, null, null));
        // then
        assertKind(exception, TaskError.INVALID_SCHEDULE, "/endDateExclusive");
    }

    @Test
    void rejectsAnEndTimeWithoutAStartTime() {
        // when
        ApiException exception = rejected(new TaskSchedule.Fields(null, null, null, START));
        // then
        assertKind(exception, TaskError.INVALID_SCHEDULE, "/endAt");
    }

    @Test
    void rejectsAWholeDayRangeEndingOnItsStartDate() {
        // when
        ApiException exception = rejected(new TaskSchedule.Fields(DAY, DAY, null, null));
        // then
        assertKind(exception, TaskError.INVALID_SCHEDULE_RANGE, "/endDateExclusive");
    }

    @Test
    void rejectsAWholeDayRangeEndingBeforeItsStartDate() {
        // given
        LocalDate earlier = DAY.minusDays(1);
        // when
        ApiException exception = rejected(new TaskSchedule.Fields(DAY, earlier, null, null));
        // then
        assertKind(exception, TaskError.INVALID_SCHEDULE_RANGE, "/endDateExclusive");
    }

    @Test
    void acceptsTheFirstAndLastAcceptedYears() {
        // given
        LocalDate firstDay = LocalDate.of(2000, 1, 1);
        LocalDate lastDay = LocalDate.of(3000, 12, 31);
        LocalDate lastExclusiveEnd = LocalDate.of(3001, 1, 1);
        LocalDateTime lastMoment = LocalDateTime.of(3000, 12, 31, 23, 59);
        LocalDateTime beforeLastMoment = LocalDateTime.of(3000, 12, 31, 23, 0);
        // when
        TaskSchedule firstDaySchedule = create(firstDay, null, null, null);
        TaskSchedule lastRange = create(lastDay, lastExclusiveEnd, null, null);
        TaskSchedule lastPoint = create(null, null, lastMoment, null);
        TaskSchedule lastSpan = create(null, null, beforeLastMoment, lastMoment);
        // then
        assertThat(firstDaySchedule).isEqualTo(new TaskSchedule.AllDay(firstDay, null, WARSAW));
        assertThat(lastRange).isEqualTo(new TaskSchedule.AllDay(lastDay, lastExclusiveEnd, WARSAW));
        assertThat(lastPoint).isEqualTo(new TaskSchedule.Point(lastMoment, WARSAW));
        assertThat(lastSpan).isEqualTo(new TaskSchedule.Span(beforeLastMoment, lastMoment, WARSAW));
        assertThat(firstDaySchedule.deadline()).contains(Instant.parse("2000-01-01T23:00:00Z"));
        assertThat(lastRange.deadline()).contains(Instant.parse("3000-12-31T23:00:00Z"));
        assertThat(lastPoint.deadline()).contains(Instant.parse("3000-12-31T22:59:00Z"));
        assertThat(lastSpan.deadline()).contains(Instant.parse("3000-12-31T22:59:00Z"));
    }

    @Test
    void rejectsDatesOutsideTheAcceptedYearsAtTheirField() {
        // given
        LocalDate beforeFirstYear = LocalDate.of(1999, 12, 31);
        LocalDate afterLastYear = LocalDate.of(3001, 1, 1);
        LocalDate afterLastExclusiveEnd = LocalDate.of(3001, 1, 2);
        LocalDateTime beforeFirstMoment = LocalDateTime.of(1999, 12, 31, 23, 59);
        LocalDateTime afterLastMoment = LocalDateTime.of(3001, 1, 1, 0, 0);
        // when
        ApiException earlyStartDate = rejected(new TaskSchedule.Fields(beforeFirstYear, null, null, null));
        ApiException lateStartDate = rejected(new TaskSchedule.Fields(afterLastYear, null, null, null));
        ApiException lateExclusiveEnd = rejected(new TaskSchedule.Fields(DAY, afterLastExclusiveEnd, null, null));
        ApiException earlyStartAt = rejected(new TaskSchedule.Fields(null, null, beforeFirstMoment, null));
        ApiException lateEndAt = rejected(new TaskSchedule.Fields(null, null, START, afterLastMoment));
        ApiException extremeEndDate = rejected(new TaskSchedule.Fields(DAY, LocalDate.MAX, null, null));
        ApiException extremeEndAt = rejected(new TaskSchedule.Fields(null, null, START, LocalDateTime.MAX));
        // then
        assertKind(earlyStartDate, TaskError.INVALID_SCHEDULE, "/startDate");
        assertKind(lateStartDate, TaskError.INVALID_SCHEDULE, "/startDate");
        assertKind(lateExclusiveEnd, TaskError.INVALID_SCHEDULE, "/endDateExclusive");
        assertKind(earlyStartAt, TaskError.INVALID_SCHEDULE, "/startAt");
        assertKind(lateEndAt, TaskError.INVALID_SCHEDULE, "/endAt");
        assertKind(extremeEndDate, TaskError.INVALID_SCHEDULE, "/endDateExclusive");
        assertKind(extremeEndAt, TaskError.INVALID_SCHEDULE, "/endAt");
    }

    @Test
    void rejectsATimeRangeEndingAtItsStart() {
        // when
        ApiException exception = rejected(new TaskSchedule.Fields(null, null, START, START));
        // then
        assertKind(exception, TaskError.INVALID_SCHEDULE_RANGE, "/endAt");
    }

    @Test
    void rejectsATimeRangeEndingBeforeItsStart() {
        // given
        LocalDateTime earlier = START.minusHours(1);
        // when
        ApiException exception = rejected(new TaskSchedule.Fields(null, null, START, earlier));
        // then
        assertKind(exception, TaskError.INVALID_SCHEDULE_RANGE, "/endAt");
    }

    @Test
    void rejectsAStartInTheSpringGap() {
        // given
        LocalDateTime gap = LocalDateTime.of(2025, 3, 30, 2, 30);
        // when
        ApiException exception = rejected(new TaskSchedule.Fields(null, null, gap, null));
        // then
        assertKind(exception, TaskError.INVALID_SCHEDULE, "/startAt");
    }

    @Test
    void rejectsAnEndInTheSpringGap() {
        // given
        LocalDateTime beforeGap = LocalDateTime.of(2025, 3, 30, 1, 30);
        LocalDateTime gap = LocalDateTime.of(2025, 3, 30, 2, 30);
        // when
        ApiException exception = rejected(new TaskSchedule.Fields(null, null, beforeGap, gap));
        // then
        assertKind(exception, TaskError.INVALID_SCHEDULE, "/endAt");
    }

    @Test
    void aStoredPointInTheSpringGapStaysReadableAndMovesForward() {
        // given
        LocalDateTime gap = LocalDateTime.of(2025, 3, 30, 2, 30);
        // when
        TaskSchedule.Point point = new TaskSchedule.Point(gap, WARSAW);
        // then
        assertThat(point.startAt()).isEqualTo(gap);
        assertThat(point.deadline()).contains(Instant.parse("2025-03-30T01:30:00Z"));
    }

    @Test
    void aStoredSpanInTheSpringGapStaysReadableAndUsesItsEnd() {
        // given
        LocalDateTime gap = LocalDateTime.of(2025, 3, 30, 2, 30);
        LocalDateTime end = LocalDateTime.of(2025, 3, 30, 3, 0);
        // when
        TaskSchedule.Span span = new TaskSchedule.Span(gap, end, WARSAW);
        // then
        assertThat(span.endAt()).isEqualTo(end);
        assertThat(span.deadline()).contains(Instant.parse("2025-03-30T01:00:00Z"));
    }

    @Test
    @SuppressWarnings("NullAway")
    void theConstructorsRejectNullInRequiredFields() {
        // when
        Throwable noZone = catchThrowable(() -> new TaskSchedule.None(null));
        Throwable noStartDate = catchThrowable(() -> new TaskSchedule.AllDay(null, null, WARSAW));
        Throwable noStartAt = catchThrowable(() -> new TaskSchedule.Point(null, WARSAW));
        Throwable noPointZone = catchThrowable(() -> new TaskSchedule.Point(START, null));
        Throwable noSpanStart = catchThrowable(() -> new TaskSchedule.Span(null, END, WARSAW));
        Throwable noSpanEnd = catchThrowable(() -> new TaskSchedule.Span(START, null, WARSAW));
        // then
        assertThat(noZone).isInstanceOf(NullPointerException.class);
        assertThat(noStartDate).isInstanceOf(NullPointerException.class);
        assertThat(noStartAt).isInstanceOf(NullPointerException.class);
        assertThat(noPointZone).isInstanceOf(NullPointerException.class);
        assertThat(noSpanStart).isInstanceOf(NullPointerException.class);
        assertThat(noSpanEnd).isInstanceOf(NullPointerException.class);
    }

    @Test
    void wholeDaySchedulesAreDueAtTheNextMidnight() {
        // given
        LocalDate endDateExclusive = DAY.plusDays(3);
        ZoneId santiago = ZoneId.of("America/Santiago");
        LocalDate santiagoDay = LocalDate.of(2025, 9, 6);
        // when
        TaskSchedule singleDay = create(DAY, null, null, null);
        TaskSchedule range = create(DAY, endDateExclusive, null, null);
        TaskSchedule gapMidnight = new TaskSchedule.AllDay(santiagoDay, null, santiago);
        // then
        assertThat(singleDay.deadline()).contains(Instant.parse("2025-07-01T22:00:00Z"));
        assertThat(range.deadline()).contains(Instant.parse("2025-07-03T22:00:00Z"));
        assertThat(gapMidnight.deadline()).contains(Instant.parse("2025-09-07T04:00:00Z"));
    }

    @Test
    void timedSchedulesAreDueAtTheirLocalEnd() {
        // given
        LocalDateTime overlap = LocalDateTime.of(2025, 10, 26, 2, 30);
        // when
        TaskSchedule point = create(null, null, START, null);
        TaskSchedule span = create(null, null, START, END);
        TaskSchedule overlapPoint = create(null, null, overlap, null);
        // then
        assertThat(point.deadline()).contains(Instant.parse("2025-07-01T07:00:00Z"));
        assertThat(span.deadline()).contains(Instant.parse("2025-07-01T08:30:00Z"));
        assertThat(overlapPoint.deadline()).contains(Instant.parse("2025-10-26T00:30:00Z"));
    }

    @Test
    void aScheduleWithoutDatesOrTimesHasNoDeadline() {
        // when
        TaskSchedule schedule = create(null, null, null, null);
        // then
        assertThat(schedule.deadline()).isEmpty();
    }

    private static TaskSchedule create(
            @Nullable LocalDate startDate,
            @Nullable LocalDate endDateExclusive,
            @Nullable LocalDateTime startAt,
            @Nullable LocalDateTime endAt) {
        return TaskSchedule.create(new TaskSchedule.Fields(startDate, endDateExclusive, startAt, endAt), WARSAW);
    }

    private static ApiException rejected(TaskSchedule.Fields fields) {
        return catchThrowableOfType(() -> TaskSchedule.create(fields, WARSAW), ApiException.class);
    }

    private static void assertKind(ApiException exception, TaskError error, String pointer) {
        assertThat(exception.getErrorCode()).isEqualTo(error);
        assertThat((List<?>) exception.getFieldErrors()).extracting("pointer").containsExactly(pointer);
    }
}
