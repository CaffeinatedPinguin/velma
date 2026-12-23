package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.Dashboard;
import dev.velma.payments.PaymentFilter;
import dev.velma.payments.domain.OccurrenceFacts;
import dev.velma.payments.domain.PaymentSummary;
import dev.velma.payments.domain.PaymentSummaryCalculator;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Builds the month view in a constant number of queries: the services with their tags, the occurrences of the
 * month, the open ones that are carried or owed today, the open ones without a month, the settled facts of the
 * three months before, the periods of the month that already have an occurrence, the one-off tags, the tag
 * catalog and the methods. Every sum comes from the domain calculators; nothing is added up in a query. The read
 * is one transaction.
 */
@Component
@RequiredArgsConstructor
public class DashboardViews {

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentServiceRepository services;

    private final PaymentServiceTagRepository serviceTags;

    private final MonthProjections projections;

    private final MonthHistory history;

    private final DisplayLookups lookups;

    /** The dashboard of the month; {@code today} is today in the zone of the person. */
    @Transactional(readOnly = true)
    public Dashboard of(PersonId owner, YearMonth month, LocalDate today, PaymentFilter filter) {
        ReadContext context = context(owner, filter);
        var query = new MonthQuery(owner, month, today, OccurrenceFilter.of(owner, filter));
        OccurrenceFilter occurrenceFilter = query.filter();
        LocalDate first = month.atDay(1);
        LocalDate last = month.atEndOfMonth();
        LocalDate owedEnd = query.todayMonth().atEndOfMonth();
        List<PaymentOccurrenceEntity> entities = new ArrayList<>(occurrences.inMonths(occurrenceFilter, first, last));
        entities.addAll(occurrences.openOutside(occurrenceFilter, first, last, owedEnd));
        List<PaymentOccurrenceEntity> undated = occurrences.undatedOpen(occurrenceFilter);
        List<OccurrenceFacts> facts = entities.stream().map(MonthRows::factsOf).toList();
        PaymentSummary summary = PaymentSummaryCalculator.summarize(month, today, facts);
        PaymentSummary owed = PaymentSummaryCalculator.summarize(query.todayMonth(), today, facts);

        List<MonthRows.Entry> listed = MonthRows.listed(query, entities, undated);
        List<MonthProjections.Plan> plans = projections.plan(query, context);
        List<PaymentServiceEntity> projected =
                plans.stream().map(MonthProjections.Plan::getService).toList();

        DisplayData display = lookups.load(owner, context, listed, projected);
        List<Dashboard.Row> rows = listed.stream()
                .map(entry -> MonthRows.row(entry, context, display, today))
                .toList();

        List<Dashboard.Projection> virtual = plans.stream()
                .map(plan -> MonthProjections.projection(plan, context, display, today))
                .toList();

        List<Dashboard.MonthHistory> previous = history.of(occurrenceFilter, month);
        return new Dashboard(
                today,
                month,
                summary.currencies(),
                summary.progress(),
                OwedView.of(owed, entities, undated, today),
                RunRates.averageCost(context, today),
                previous,
                rows,
                virtual);
    }

    /** The services of the person with their tag assignments, read once for one view. */
    ReadContext context(PersonId owner, PaymentFilter filter) {
        var serviceRows = services.findAllByPersonId(owner.value());
        var assignments = serviceTags.findAllByPersonId(owner.value());

        return new ReadContext(owner, filter, serviceRows, assignments);
    }
}
