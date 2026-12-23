package dev.velma.payments.domain;

import java.time.LocalDate;

/**
 * A requested new rhythm: where it starts and how it repeats.
 *
 * @param startsOn the date the new rhythm starts, which is also one of its periods
 */
public record ScheduleRhythm(LocalDate startsOn, ScheduleUnit unit, int interval, ScheduleVariant variant) {}
