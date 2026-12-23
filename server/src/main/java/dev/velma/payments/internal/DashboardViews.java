package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.Dashboard;
import dev.velma.payments.PaymentFilter;
import dev.velma.payments.PaymentOccurrence;
import dev.velma.payments.ServiceMethod;
import dev.velma.payments.domain.AmountTotal;
import dev.velma.payments.domain.OccurrenceBucket;
import dev.velma.payments.domain.OccurrenceClassifier;
import dev.velma.payments.domain.OccurrenceFacts;
import dev.velma.payments.domain.PaymentScheduleCalculator;
import dev.velma.payments.domain.PaymentStatisticsCalculator;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.PaymentSummary;
import dev.velma.payments.domain.PaymentSummaryCalculator;
import dev.velma.payments.domain.RunRateCalculator;
import dev.velma.payments.domain.RunRateItem;
import dev.velma.payments.domain.ServiceState;
import dev.velma.payments.domain.ServiceStatePolicy;
import dev.velma.payments.domain.StatisticsTable;
import dev.velma.payments.domain.StatisticsWindow;
import dev.velma.tags.Tag;
import dev.velma.tags.TagService;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Builds the month view in a constant number of queries: the services with their tags, the occurrences of the
 * month, the open ones that are carried or owed today, the settled facts of the three months before, the
 * periods of the month that already have an occurrence, the one-off tags, the tag catalog and the methods.
 * Every sum comes from the domain calculators; nothing is added up in a query. The read is one transaction.
 */
@Component
@RequiredArgsConstructor
public class DashboardViews {

    private static final int HISTORY_MONTHS = 3;

    private static final Set<PaymentStatus> PAID = EnumSet.of(PaymentStatus.PAID_MANUAL, PaymentStatus.AUTO_SETTLED);

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentServiceRepository services;

    private final PaymentServiceTagRepository serviceTags;

    private final PaymentOccurrenceTagRepository occurrenceTags;

    private final PaymentMethodRepository methods;

    private final TagService tags;

    /** The dashboard of the month; {@code today} is today in the zone of the person. */
    @Transactional(readOnly = true)
    public Dashboard of(PersonId owner, YearMonth month, LocalDate today, PaymentFilter filter) {
        ReadContext context = context(owner, filter);
        OccurrenceFilter query = OccurrenceFilter.of(owner, filter);
        YearMonth todayMonth = YearMonth.from(today);
        LocalDate first = month.atDay(1);
        LocalDate last = month.atEndOfMonth();
        List<PaymentOccurrenceEntity> entities = new ArrayList<>(occurrences.inMonths(query, first, last));
        entities.addAll(occurrences.openOutside(query, first, last, todayMonth.atEndOfMonth()));
        List<OccurrenceFacts> facts =
                entities.stream().map(DashboardViews::factsOf).toList();

        PaymentSummary summary = PaymentSummaryCalculator.summarize(month, today, facts);
        PaymentSummary owed = PaymentSummaryCalculator.summarize(todayMonth, today, facts);
        List<PaymentOccurrenceEntity> undated = occurrences.undatedOpen(query);
        Dashboard.PayNow payNow = payNow(owed, entities, undated, today, todayMonth);

        List<Candidate> shown = entities.stream()
                .map(entity -> candidate(entity, month, today, todayMonth))
                .filter(candidate -> candidate.shown)
                .sorted(Comparator.comparing(
                                (Candidate c) -> c.entity.getDueDate(), Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(c -> c.entity.getExpectedDate(), Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(c -> c.entity.getId()))
                .collect(java.util.stream.Collectors.toCollection(ArrayList::new));
        if (month.equals(todayMonth)) {
            undated.forEach(entity -> shown.add(Candidate.undated(entity)));
        }
        List<ProjectionPlan> plans = projections(owner, context, month, today);

        Lookups lookups = lookups(owner, context, shown, plans);
        List<Dashboard.Row> rows =
                shown.stream().map(c -> row(c, context, lookups, today)).toList();
        List<Dashboard.Projection> projections = plans.stream()
                .map(plan -> projection(plan, context, lookups, today))
                .toList();
        return new Dashboard(
                today,
                month,
                summary.currencies(),
                summary.progress(),
                payNow,
                averageCost(context, today),
                history(query, month),
                rows,
                projections);
    }

    ReadContext context(PersonId owner, PaymentFilter filter) {
        return new ReadContext(
                owner, filter, services.findAllByPersonId(owner.value()), serviceTags.findAllByPersonId(owner.value()));
    }

    static OccurrenceFacts factsOf(PaymentOccurrenceEntity entity) {
        return new OccurrenceFacts(
                entity.getServiceId(),
                entity.getStatus(),
                entity.getAmount(),
                entity.getCurrency(),
                entity.getDueDate(),
                entity.getExpectedDate());
    }

    private static Dashboard.PayNow payNow(
            PaymentSummary owed,
            List<PaymentOccurrenceEntity> entities,
            List<PaymentOccurrenceEntity> undated,
            LocalDate today,
            YearMonth todayMonth) {
        List<Dashboard.PayNowCurrency> summed = owed.currencies().stream()
                .map(total -> new Dashboard.PayNowCurrency(
                        total.currency(),
                        total.toPayNow(),
                        total.awaitingInvoice().plus(total.carriedAwaitingInvoice())))
                .toList();
        int queue = 0;
        int awaiting = 0;
        for (PaymentOccurrenceEntity entity : entities) {
            OccurrenceFacts facts = factsOf(entity);
            YearMonth itemMonth = OccurrenceClassifier.dashboardMonth(facts).orElse(null);
            if (itemMonth != null && !itemMonth.isAfter(todayMonth)) {
                OccurrenceBucket bucket = OccurrenceClassifier.bucket(facts, today);
                queue += bucket == OccurrenceBucket.DUE || bucket == OccurrenceBucket.OVERDUE ? 1 : 0;
                awaiting += bucket == OccurrenceBucket.AWAITING_INVOICE ? 1 : 0;
            }
        }
        List<Dashboard.PayNowCurrency> currencies = withUndated(summed, undated);
        return new Dashboard.PayNow(currencies, owed.overdueCount(), queue, awaiting + undated.size());
    }

    /** Adds the payments without a month to the amounts waiting for an invoice, per currency. */
    private static List<Dashboard.PayNowCurrency> withUndated(
            List<Dashboard.PayNowCurrency> summed, List<PaymentOccurrenceEntity> undated) {
        if (undated.isEmpty()) {
            return summed;
        }
        Map<String, Dashboard.PayNowCurrency> byCurrency = new java.util.TreeMap<>(
                Comparator.comparing((String code) -> code.isEmpty()).thenComparing(Comparator.naturalOrder()));
        summed.forEach(item -> byCurrency.put(item.currency() == null ? "" : item.currency(), item));
        for (PaymentOccurrenceEntity entity : undated) {
            String key = entity.getCurrency() == null ? "" : entity.getCurrency();
            Dashboard.PayNowCurrency before = byCurrency.getOrDefault(
                    key, new Dashboard.PayNowCurrency(entity.getCurrency(), AmountTotal.empty(), AmountTotal.empty()));
            byCurrency.put(
                    key,
                    new Dashboard.PayNowCurrency(
                            before.currency(),
                            before.toPay(),
                            before.awaitingInvoice().withAmount(entity.getAmount())));
        }
        return List.copyOf(byCurrency.values());
    }

    private static final class Candidate {
        private final PaymentOccurrenceEntity entity;
        private final OccurrenceBucket bucket;
        private final @Nullable YearMonth month;
        private final boolean undated;
        private final boolean shown;
        private final boolean carried;
        private final boolean payNow;

        Candidate(
                PaymentOccurrenceEntity entity,
                OccurrenceBucket bucket,
                @Nullable YearMonth month,
                YearMonth selected,
                YearMonth todayMonth) {
            this.entity = entity;
            this.bucket = bucket;
            this.month = month == null ? selected : month;
            this.undated = false;
            boolean openDebt = bucket == OccurrenceBucket.OVERDUE || bucket == OccurrenceBucket.AWAITING_INVOICE;
            this.carried = month != null && month.isBefore(selected) && openDebt;
            this.shown = month != null && (month.equals(selected) || carried);
            this.payNow = month != null
                    && !month.isAfter(todayMonth)
                    && (bucket == OccurrenceBucket.DUE || bucket == OccurrenceBucket.OVERDUE);
        }

        private Candidate(PaymentOccurrenceEntity entity) {
            this.entity = entity;
            this.bucket = OccurrenceBucket.AWAITING_INVOICE;
            this.month = null;
            this.undated = true;
            this.shown = true;
            this.carried = false;
            this.payNow = false;
        }

        static Candidate undated(PaymentOccurrenceEntity entity) {
            return new Candidate(entity);
        }
    }

    private static Candidate candidate(
            PaymentOccurrenceEntity entity, YearMonth selected, LocalDate today, YearMonth todayMonth) {
        OccurrenceFacts facts = factsOf(entity);
        return new Candidate(
                entity,
                OccurrenceClassifier.bucket(facts, today),
                OccurrenceClassifier.dashboardMonth(facts).orElse(null),
                selected,
                todayMonth);
    }

    private record ProjectionPlan(PaymentServiceEntity service, LocalDate period) {}

    /** The periods of the month that no occurrence stands for and that are not reached yet. */
    private List<ProjectionPlan> projections(PersonId owner, ReadContext context, YearMonth month, LocalDate today) {
        if (month.isBefore(YearMonth.from(today))) {
            return List.of();
        }
        Set<ServicePeriod> existing =
                new HashSet<>(occurrences.periodsBetween(owner.value(), month.atDay(1), month.atEndOfMonth()));
        List<ProjectionPlan> plans = new ArrayList<>();
        for (PaymentServiceEntity service : context.allServices()) {
            if (!context.passes(service)) {
                continue;
            }
            LocalDate end = ServiceStatePolicy.generationEnd(service.getEndDate(), context.isRenewed(service));
            LocalDate from =
                    month.atDay(1).isBefore(service.getEffectiveFrom()) ? service.getEffectiveFrom() : month.atDay(1);
            LocalDate to = end != null && end.isBefore(month.atEndOfMonth()) ? end : month.atEndOfMonth();
            for (LocalDate period : PaymentScheduleCalculator.periodsBetween(service.rule(), from, to)) {
                boolean reached = service.getScheduleUnit().isReached(period, today);
                if (!reached && !existing.contains(new ServicePeriod(service.getId(), period))) {
                    plans.add(new ProjectionPlan(service, period));
                }
            }
        }
        plans.sort(Comparator.comparing(ProjectionPlan::period)
                .thenComparing(plan -> plan.service().getId()));
        return plans;
    }

    private record Lookups(Map<UUID, Tag> tags, Map<UUID, ServiceMethod> methods, Map<UUID, List<UUID>> oneOffTagIds) {}

    private Lookups lookups(PersonId owner, ReadContext context, List<Candidate> shown, List<ProjectionPlan> plans) {
        List<UUID> oneOffIds = shown.stream()
                .filter(c -> c.entity.getServiceId() == null)
                .map(c -> c.entity.getId())
                .toList();
        Map<UUID, List<UUID>> oneOffTags = new java.util.HashMap<>();
        if (!oneOffIds.isEmpty()) {
            for (PaymentOccurrenceTagEntity assignment :
                    occurrenceTags.findAllByOccurrenceIdInAndPersonId(oneOffIds, owner.value())) {
                oneOffTags
                        .computeIfAbsent(assignment.getOccurrenceId(), id -> new ArrayList<>())
                        .add(assignment.getTagId());
            }
        }
        Set<UUID> tagIds = new TreeSet<>();
        Set<UUID> methodIds = new TreeSet<>();
        oneOffTags.values().forEach(tagIds::addAll);
        for (Candidate c : shown) {
            PaymentServiceEntity service = context.service(c.entity.getServiceId());
            if (service != null) {
                tagIds.addAll(context.tagIdsOf(service.getId()));
            }
            UUID method = methodIdOf(c.entity, service);
            if (method != null) {
                methodIds.add(method);
            }
        }
        for (ProjectionPlan plan : plans) {
            tagIds.addAll(context.tagIdsOf(plan.service().getId()));
            if (plan.service().getDefaultMethodId() != null) {
                methodIds.add(plan.service().getDefaultMethodId());
            }
        }
        return new Lookups(context.tagsById(tags, tagIds), context.methodsById(methods, methodIds), oneOffTags);
    }

    private static @Nullable UUID methodIdOf(PaymentOccurrenceEntity entity, @Nullable PaymentServiceEntity service) {
        if (entity.getStatus().isPaid()) {
            return entity.getSettledMethodId();
        }
        if (entity.getChosenMethodId() != null) {
            return entity.getChosenMethodId();
        }
        return service == null ? null : service.getDefaultMethodId();
    }

    private static Dashboard.Row row(Candidate c, ReadContext context, Lookups lookups, LocalDate today) {
        PaymentOccurrenceEntity entity = c.entity;
        PaymentServiceEntity service = context.service(entity.getServiceId());
        PaymentOccurrence occurrence = PaymentServiceMapper.toOccurrence(entity);
        List<UUID> tagIds = service == null
                ? lookups.oneOffTagIds().getOrDefault(entity.getId(), List.of())
                : List.copyOf(context.tagIdsOf(service.getId()));
        UUID methodId = methodIdOf(entity, service);
        String title = entity.getTitle() != null ? entity.getTitle() : service == null ? "" : service.getTitle();
        return new Dashboard.Row(
                occurrence,
                title,
                service == null ? null : context.linkOf(service),
                service == null ? null : context.modeOf(service),
                service == null ? null : service.provider(),
                OccurrenceClassifier.isOverdue(entity.getStatus(), entity.getDueDate(), today),
                c.bucket,
                c.carried,
                c.payNow,
                c.undated,
                daysFromToday(entity.getDueDate(), today),
                c.month,
                ReadContext.pick(lookups.tags(), tagIds),
                methodId == null ? null : lookups.methods().get(methodId));
    }

    private static Dashboard.Projection projection(
            ProjectionPlan plan, ReadContext context, Lookups lookups, LocalDate today) {
        PaymentServiceEntity service = plan.service();
        boolean fixed = service.getVariant().hasDueDate();
        LocalDate due = service.getVariant().dueDate(plan.period());
        UUID methodId = service.getDefaultMethodId();
        return new Dashboard.Projection(
                context.linkOf(service),
                service.getSettleMode(),
                service.provider(),
                plan.period(),
                due,
                fixed ? service.getDefaultAmount() : null,
                fixed ? service.getCurrency() : null,
                daysFromToday(due, today),
                ReadContext.pick(lookups.tags(), List.copyOf(context.tagIdsOf(service.getId()))),
                methodId == null ? null : lookups.methods().get(methodId));
    }

    private static @Nullable Integer daysFromToday(@Nullable LocalDate date, LocalDate today) {
        return date == null ? null : (int) ChronoUnit.DAYS.between(today, date);
    }

    private static List<Dashboard.CurrencyAmount> averageCost(ReadContext context, LocalDate today) {
        List<RunRateItem> items = context.allServices().stream()
                .filter(context::passes)
                .filter(service -> ServiceStatePolicy.state(service.getEndDate(), today) == ServiceState.ACTIVE)
                .filter(service -> service.getDefaultAmount() != null && service.getCurrency() != null)
                .map(service -> new RunRateItem(
                        service.getDefaultAmount(),
                        service.getCurrency(),
                        service.getScheduleUnit(),
                        service.getIntervalCount()))
                .toList();
        return RunRateCalculator.monthlyCostPerCurrency(items).entrySet().stream()
                .map(entry -> new Dashboard.CurrencyAmount(entry.getKey(), entry.getValue()))
                .toList();
    }

    /** The settled sums of the three months before the selected one, newest first, from the facts of that window. */
    private List<Dashboard.MonthHistory> history(OccurrenceFilter query, YearMonth month) {
        YearMonth first = month.minusMonths(HISTORY_MONTHS);
        List<OccurrenceFacts> facts = occurrences.factsInMonths(
                query, PAID, first.atDay(1), month.minusMonths(1).atEndOfMonth());
        List<StatisticsTable> tables =
                PaymentStatisticsCalculator.settledPerMonth(new StatisticsWindow(first, HISTORY_MONTHS), facts);
        List<Dashboard.MonthHistory> history = new ArrayList<>();
        for (int index = HISTORY_MONTHS - 1; index >= 0; index--) {
            List<Dashboard.HistoryCurrency> currencies = new ArrayList<>();
            for (StatisticsTable table : tables) {
                AmountTotal total = table.monthTotals().get(index);
                currencies.add(new Dashboard.HistoryCurrency(table.currency(), total));
            }
            history.add(new Dashboard.MonthHistory(first.plusMonths(index), currencies));
        }
        return history;
    }
}
