package dev.velma.payments.internal;

import dev.velma.payments.Dashboard;
import dev.velma.payments.ServiceMethod;
import dev.velma.payments.domain.PaymentScheduleCalculator;
import dev.velma.payments.domain.ServiceStatePolicy;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * The virtual periods of the selected month: not reached yet, without an occurrence for the period (also when
 * its due date was moved to another month), inside the end date and the renewal cut. Computed from the rhythm,
 * never stored.
 */
@Component
@RequiredArgsConstructor
class MonthProjections {

    private static final Comparator<Plan> ORDER = Comparator.comparing(Plan::getPeriod)
            .thenComparing(plan -> plan.getService().getId());

    private final PaymentOccurrenceRepository occurrences;

    /** One planned period of a service. */
    @Getter(AccessLevel.PACKAGE)
    @RequiredArgsConstructor
    static final class Plan {

        private final PaymentServiceEntity service;

        private final LocalDate period;
    }

    List<Plan> plan(MonthQuery query, ReadContext context) {
        YearMonth month = query.month();
        if (month.isBefore(query.todayMonth())) {
            return List.of();
        }

        LocalDate monthStart = month.atDay(1);
        LocalDate monthEnd = month.atEndOfMonth();
        UUID person = query.owner().value();
        Set<ServicePeriod> existing = new HashSet<>(occurrences.periodsBetween(person, monthStart, monthEnd));
        List<Plan> plans = new ArrayList<>();
        for (PaymentServiceEntity service : context.allServices()) {
            if (context.passes(service)) {
                plans.addAll(periodsOf(service, context, query, existing));
            }
        }

        plans.sort(ORDER);
        return plans;
    }

    private static List<Plan> periodsOf(
            PaymentServiceEntity service, ReadContext context, MonthQuery query, Set<ServicePeriod> existing) {
        LocalDate monthStart = query.month().atDay(1);
        LocalDate monthEnd = query.month().atEndOfMonth();
        LocalDate end = ServiceStatePolicy.generationEnd(service.getEndDate(), context.isRenewed(service));
        LocalDate from = monthStart.isBefore(service.getEffectiveFrom()) ? service.getEffectiveFrom() : monthStart;
        LocalDate to = end != null && end.isBefore(monthEnd) ? end : monthEnd;
        List<Plan> plans = new ArrayList<>();
        for (LocalDate period : PaymentScheduleCalculator.periodsBetween(service.rule(), from, to)) {
            boolean reached = service.getScheduleUnit().isReached(period, query.today());
            if (!reached && !existing.contains(new ServicePeriod(service.getId(), period))) {
                plans.add(new Plan(service, period));
            }
        }

        return plans;
    }

    static Dashboard.Projection projection(Plan plan, ReadContext context, DisplayData display, LocalDate today) {
        PaymentServiceEntity service = plan.getService();
        boolean fixed = service.getVariant().hasDueDate();
        LocalDate due = service.getVariant().dueDate(plan.getPeriod());
        ServiceMethod method = display.method(service.getDefaultMethodId());

        return new Dashboard.Projection(
                context.linkOf(service),
                service.getSettleMode(),
                service.provider(),
                plan.getPeriod(),
                due,
                fixed ? service.getDefaultAmount() : null,
                fixed ? service.getCurrency() : null,
                MonthRows.daysFromToday(due, today),
                display.tagsOfService(service, context),
                method);
    }
}
