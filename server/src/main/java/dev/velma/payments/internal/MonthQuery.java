package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import java.time.LocalDate;
import java.time.YearMonth;

/**
 * What one month view is read for.
 *
 * @param today today in the zone of the person
 * @param filter the filters as the queries bind them
 */
record MonthQuery(PersonId owner, YearMonth month, LocalDate today, OccurrenceFilter filter) {

    /** The month of today. */
    YearMonth todayMonth() {
        return YearMonth.from(today);
    }
}
