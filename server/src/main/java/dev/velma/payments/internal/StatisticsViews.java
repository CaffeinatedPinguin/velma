package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentFilter;
import dev.velma.payments.PaymentStatistics;
import dev.velma.payments.ServiceLink;
import dev.velma.payments.domain.OccurrenceClassifier;
import dev.velma.payments.domain.OccurrenceFacts;
import dev.velma.payments.domain.PaymentAmounts;
import dev.velma.payments.domain.PaymentStatisticsCalculator;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.ServiceState;
import dev.velma.payments.domain.ServiceStatePolicy;
import dev.velma.payments.domain.StatisticsRow;
import dev.velma.payments.domain.StatisticsTable;
import dev.velma.payments.domain.StatisticsWindow;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Builds the statistics of consecutive months in a constant number of queries: the services, and the paid and
 * skipped facts of the window. A month is assigned like on the month view, by the same classifier.
 */
@Component
@RequiredArgsConstructor
public class StatisticsViews {

    /** The months of the window; fixed by the screen. */
    public static final int WINDOW_MONTHS = 6;

    private static final EnumSet<PaymentStatus> COUNTED =
            EnumSet.of(PaymentStatus.PAID_MANUAL, PaymentStatus.AUTO_SETTLED, PaymentStatus.SKIPPED);

    private final PaymentOccurrenceRepository occurrences;

    private final DashboardViews dashboard;

    /** The statistics of the window that starts at {@code first}; {@code today} is today in the zone of the person. */
    @Transactional(readOnly = true)
    public PaymentStatistics of(PersonId owner, YearMonth first, LocalDate today, PaymentFilter filter) {
        ReadContext context = dashboard.context(owner, filter);
        StatisticsWindow window = new StatisticsWindow(first, WINDOW_MONTHS);
        YearMonth last = first.plusMonths(WINDOW_MONTHS - 1L);
        List<OccurrenceFacts> facts = occurrences.factsInMonths(
                OccurrenceFilter.of(owner, filter), COUNTED, first.atDay(1), last.atEndOfMonth());

        List<PaymentStatistics.Table> tables = PaymentStatisticsCalculator.settledPerMonth(window, facts).stream()
                .map(table -> table(table, context, today))
                .toList();

        List<YearMonth> months = new ArrayList<>();
        for (int index = 0; index < WINDOW_MONTHS; index++) {
            months.add(first.plusMonths(index));
        }

        return new PaymentStatistics(first, months, tables, skipped(facts, first));
    }

    private static PaymentStatistics.Table table(StatisticsTable table, ReadContext context, LocalDate today) {
        List<PaymentStatistics.Line> rows =
                table.rows().stream().map(row -> line(row, context, today)).toList();

        BigDecimal known = table.grandTotal().known();
        BigDecimal exact = known.divide(BigDecimal.valueOf(WINDOW_MONTHS), MathContext.DECIMAL128);
        BigDecimal average = PaymentAmounts.round(exact);

        return new PaymentStatistics.Table(table.currency(), rows, table.monthTotals(), table.grandTotal(), average);
    }

    private static PaymentStatistics.Line line(StatisticsRow row, ReadContext context, LocalDate today) {
        PaymentServiceEntity service = context.service(row.serviceId());
        ServiceLink link = service == null ? null : context.linkOf(service);
        boolean ended = service != null && ServiceStatePolicy.state(service.getEndDate(), today) == ServiceState.ENDED;

        return new PaymentStatistics.Line(link, ended, row.months(), row.total());
    }

    private static List<PaymentStatistics.SkippedMonths> skipped(List<OccurrenceFacts> facts, YearMonth first) {
        Map<UUID, int[]> counts = new LinkedHashMap<>();
        int[] oneOff = null;
        for (OccurrenceFacts fact : facts) {
            YearMonth month = OccurrenceClassifier.dashboardMonth(fact).orElse(null);
            if (fact.status() != PaymentStatus.SKIPPED || month == null) {
                continue;
            }

            int index = (int) java.time.temporal.ChronoUnit.MONTHS.between(first, month);
            if (index < 0 || index >= WINDOW_MONTHS) {
                continue;
            }

            if (fact.serviceId() == null) {
                oneOff = oneOff == null ? new int[WINDOW_MONTHS] : oneOff;
                oneOff[index]++;
            } else {
                counts.computeIfAbsent(fact.serviceId(), id -> new int[WINDOW_MONTHS])[index]++;
            }
        }

        List<PaymentStatistics.SkippedMonths> result = new ArrayList<>();
        counts.forEach((id, cells) -> result.add(new PaymentStatistics.SkippedMonths(id, boxed(cells))));
        if (oneOff != null) {
            result.add(new PaymentStatistics.SkippedMonths(null, boxed(oneOff)));
        }

        return result;
    }

    private static List<Integer> boxed(int[] cells) {
        return java.util.Arrays.stream(cells).boxed().toList();
    }
}
