package dev.velma.payments;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.payments.internal.DashboardViews;
import dev.velma.payments.internal.StatisticsViews;
import dev.velma.web.ApiException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/**
 * The month view and the statistics of one person. Both first materialize every reached period of every
 * service and settle the due payments of the {@code AUTO} services (a bounded number of runs), then read. "Today"
 * is the day in the zone of the person, read from the {@link Clock}.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentDashboardService {

    /**
     * The largest number of automatic settling runs one read makes: with the batch size of the settings it is
     * the most rows a request settles, so a read can never loop forever; the hourly task settles the rest.
     */
    private static final int MAX_SETTLE_RUNS = 50;

    /** Years kept free at both ends of the supported range for the months a read looks around. */
    private static final int HISTORY_MARGIN_YEARS = 1;

    private static final String MONTH_POINTER = "/month";

    private final PaymentServiceCatalog catalog;

    private final OccurrenceService occurrences;

    private final DashboardViews dashboardViews;

    private final StatisticsViews statisticsViews;

    private final ProfileService profiles;

    private final Clock clock;

    /** The month view; a missing month is the month of today. */
    public Dashboard dashboard(PersonId person, @Nullable YearMonth month, PaymentFilter filter) {
        LocalDate today = prepare(person);
        YearMonth selected = month == null ? YearMonth.from(today) : requireInRange(month);

        return dashboardViews.of(person, selected, today, filter);
    }

    /** The statistics of six months starting at {@code first}; a missing start ends the window with the month of today. */
    public PaymentStatistics statistics(PersonId person, @Nullable YearMonth first, PaymentFilter filter) {
        LocalDate today = prepare(person);
        YearMonth start = first == null
                ? YearMonth.from(today).minusMonths(StatisticsViews.WINDOW_MONTHS - 1L)
                : requireInRange(first);

        return statisticsViews.of(person, start, today, filter);
    }

    private LocalDate prepare(PersonId person) {
        catalog.materializeAll(person);
        for (int run = 0; run < MAX_SETTLE_RUNS; run++) {
            AutoSettleResult result = occurrences.autoSettle(person);
            if (!result.more() || result.settled() == 0) {
                break;
            }

            log.debug(
                    "The dashboard of person {} settled {} due payments and continues.",
                    person.value(),
                    result.settled());
        }

        return clock.instant().atZone(profiles.effectiveZone(person)).toLocalDate();
    }

    private static YearMonth requireInRange(YearMonth month) {
        if (month.getYear() < PaymentLimits.DATE_MIN_YEAR + HISTORY_MARGIN_YEARS
                || month.getYear() > PaymentLimits.DATE_MAX_YEAR - HISTORY_MARGIN_YEARS) {
            log.debug("Rejected the month {}: the year is out of range.", month.getYear());
            throw ApiException.atField(PaymentError.PAYMENT_DATE_OUT_OF_RANGE, MONTH_POINTER);
        }

        return month;
    }
}
