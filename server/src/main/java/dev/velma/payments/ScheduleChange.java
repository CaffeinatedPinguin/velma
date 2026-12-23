package dev.velma.payments;

import dev.velma.payments.domain.ScheduleRhythm;
import dev.velma.payments.domain.ScheduleUnit;
import dev.velma.payments.domain.ScheduleVariant;
import java.time.LocalDate;

/**
 * A request for a new rhythm. It must start exactly at the first period that is not generated yet;
 * the new rhythm is counted from that date.
 *
 * @param startsOn the date the new rhythm starts, which is also its anchor
 */
public record ScheduleChange(LocalDate startsOn, ScheduleUnit unit, int interval, ScheduleVariant variant) {

    /** The rhythm the change asks for. */
    public ScheduleRhythm rhythm() {
        return new ScheduleRhythm(startsOn, unit, interval, variant);
    }
}
