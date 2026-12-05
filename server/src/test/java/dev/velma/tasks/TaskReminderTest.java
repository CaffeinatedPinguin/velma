package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;
import static org.assertj.core.api.Assertions.catchThrowable;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;

class TaskReminderTest {

    private static final ZoneId WARSAW = ZoneId.of("Europe/Warsaw");

    private static final LocalDate DAY = LocalDate.of(2025, 7, 1);

    private static final LocalDate SPRING_CHANGE = LocalDate.of(2025, 3, 30);

    private static final LocalDate AUTUMN_CHANGE = LocalDate.of(2025, 10, 26);

    private static final LocalDateTime MORNING = LocalDateTime.of(2025, 7, 1, 10, 0);

    private static final LocalDateTime TWO_THIRTY = LocalDateTime.of(2025, 7, 1, 2, 30);

    @Test
    void theBoundaryValuesOfMinutesBeforeAreAccepted() {
        // when
        TaskReminder shortest = new TaskReminder(TaskReminder.MIN_MINUTES_BEFORE);
        TaskReminder longest = new TaskReminder(TaskReminder.MAX_MINUTES_BEFORE);
        // then
        assertThat(shortest.minutesBefore()).isEqualTo(1);
        assertThat(longest.minutesBefore()).isEqualTo(10_080);
    }

    @Test
    void aValueBelowTheRangeIsRejected() {
        assertThatIllegalArgumentException().isThrownBy(() -> new TaskReminder(0));
    }

    @Test
    void aValueAboveTheRangeIsRejected() {
        assertThatIllegalArgumentException().isThrownBy(() -> new TaskReminder(10_081));
    }

    @Test
    void aNullReminderValueIsRejected() {
        // given
        List<Integer> values = Arrays.asList(60, null);
        // when
        Throwable thrown = catchThrowable(() -> TaskReminder.create(values));
        // then
        assertThat(thrown).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void oneTaskCannotRepeatAReminderValue() {
        // given
        List<Integer> values = List.of(60, 10, 60);
        // when
        Throwable thrown = catchThrowable(() -> TaskReminder.create(values));
        // then
        assertThat(thrown).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void theRemindersOfOneTaskKeepTheirOrder() {
        // given
        List<Integer> values = List.of(1_440, 10, 120);
        // when
        List<TaskReminder> reminders = TaskReminder.create(values);
        // then
        assertThat(reminders).containsExactly(new TaskReminder(1_440), new TaskReminder(10), new TaskReminder(120));
    }

    @Test
    void aTaskWithoutValuesHasNoReminders() {
        // when
        List<TaskReminder> reminders = TaskReminder.create(List.of());
        // then
        assertThat(reminders).isEmpty();
    }

    @Test
    void aPointFiresBeforeItsStart() {
        // given
        TaskSchedule point = new TaskSchedule.Point(MORNING, WARSAW);
        TaskReminder reminder = new TaskReminder(60);
        // when
        Instant fireAt = reminder.fireAt(point);
        // then
        assertThat(fireAt).isEqualTo(Instant.parse("2025-07-01T07:00:00Z"));
    }

    @Test
    void aWholeDayFiresBeforeNineInTheTaskZone() {
        // given
        TaskSchedule day = new TaskSchedule.AllDay(DAY, null, WARSAW);
        TaskReminder reminder = new TaskReminder(60);
        // when
        Instant fireAt = reminder.fireAt(day);
        // then
        assertThat(fireAt).isEqualTo(Instant.parse("2025-07-01T06:00:00Z"));
    }

    @Test
    void aWholeDayWithAnExplicitSingleDayEndFiresBeforeNine() {
        // given
        TaskSchedule day = new TaskSchedule.AllDay(DAY, DAY.plusDays(1), WARSAW);
        TaskReminder reminder = new TaskReminder(60);
        // when
        Instant fireAt = reminder.fireAt(day);
        // then
        assertThat(fireAt).isEqualTo(Instant.parse("2025-07-01T06:00:00Z"));
    }

    @Test
    void aWholeDayUsesTheZoneOfTheTask() {
        // given
        ZoneId newYork = ZoneId.of("America/New_York");
        TaskSchedule day = new TaskSchedule.AllDay(DAY, null, newYork);
        TaskReminder reminder = new TaskReminder(300);
        // when
        Instant fireAt = reminder.fireAt(day);
        // then
        assertThat(fireAt).isEqualTo(Instant.parse("2025-07-01T08:00:00Z"));
    }

    @Test
    void aDayOfReminderStaysTwentyFourHoursAcrossTheSpringChange() {
        // given
        LocalDateTime afterGap = LocalDateTime.of(2025, 3, 30, 3, 0);
        TaskSchedule point = new TaskSchedule.Point(afterGap, WARSAW);
        TaskReminder reminder = new TaskReminder(1_440);
        // when
        Instant fireAt = reminder.fireAt(point);
        // then
        assertThat(fireAt).isEqualTo(Instant.parse("2025-03-29T01:00:00Z"));
    }

    @Test
    void aDayOfReminderStaysTwentyFourHoursAcrossTheAutumnChange() {
        // given
        LocalDateTime afterOverlap = LocalDateTime.of(2025, 10, 26, 3, 0);
        TaskSchedule point = new TaskSchedule.Point(afterOverlap, WARSAW);
        TaskReminder reminder = new TaskReminder(1_440);
        // when
        Instant fireAt = reminder.fireAt(point);
        // then
        assertThat(fireAt).isEqualTo(Instant.parse("2025-10-25T02:00:00Z"));
    }

    @Test
    void aScheduleWithoutAMomentCannotCarryAReminder() {
        // given
        TaskSchedule none = new TaskSchedule.None(WARSAW);
        TaskReminder reminder = new TaskReminder(10);
        // when
        Throwable thrown = catchThrowable(() -> reminder.fireAt(none));
        // then
        assertThat(thrown).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aWholeDayRangeCannotCarryAReminder() {
        // given
        LocalDate lastDay = DAY.plusDays(2);
        TaskSchedule range = new TaskSchedule.AllDay(DAY, lastDay, WARSAW);
        TaskReminder reminder = new TaskReminder(10);
        // when
        Throwable thrown = catchThrowable(() -> reminder.fireAt(range));
        // then
        assertThat(thrown).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aTimeRangeWithinOneDayCannotCarryAReminder() {
        // given
        LocalDateTime end = MORNING.plusHours(1);
        TaskSchedule span = new TaskSchedule.Span(MORNING, end, WARSAW);
        TaskReminder reminder = new TaskReminder(10);
        // when
        Throwable thrown = catchThrowable(() -> reminder.fireAt(span));
        // then
        assertThat(thrown).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aTimeRangeAcrossDaysCannotCarryAReminder() {
        // given
        LocalDateTime late = LocalDateTime.of(2025, 7, 1, 23, 0);
        LocalDateTime early = LocalDateTime.of(2025, 7, 2, 1, 0);
        TaskSchedule span = new TaskSchedule.Span(late, early, WARSAW);
        TaskReminder reminder = new TaskReminder(10);
        // when
        Throwable thrown = catchThrowable(() -> reminder.fireAt(span));
        // then
        assertThat(thrown).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void anOccurrenceInTheSpringGapMovesForward() {
        // given
        TaskSchedule point = new TaskSchedule.Point(TWO_THIRTY, WARSAW);
        TaskReminder reminder = new TaskReminder(1);
        // when
        Instant fireAt = reminder.fireAtOccurrence(point, SPRING_CHANGE);
        // then
        assertThat(fireAt).isEqualTo(Instant.parse("2025-03-30T01:29:00Z"));
    }

    @Test
    void anOccurrenceInTheAutumnOverlapUsesTheEarlierOffset() {
        // given
        TaskSchedule point = new TaskSchedule.Point(TWO_THIRTY, WARSAW);
        TaskReminder reminder = new TaskReminder(1);
        // when
        Instant fireAt = reminder.fireAtOccurrence(point, AUTUMN_CHANGE);
        // then
        assertThat(fireAt).isEqualTo(Instant.parse("2025-10-26T00:29:00Z"));
    }

    @Test
    void anOccurrenceOfAWholeDayUsesNineOClock() {
        // given
        TaskSchedule day = new TaskSchedule.AllDay(DAY, null, WARSAW);
        LocalDate occurrence = LocalDate.of(2025, 8, 5);
        TaskReminder reminder = new TaskReminder(60);
        // when
        Instant fireAt = reminder.fireAtOccurrence(day, occurrence);
        // then
        assertThat(fireAt).isEqualTo(Instant.parse("2025-08-05T06:00:00Z"));
    }
}
