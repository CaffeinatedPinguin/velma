package dev.velma.payments.internal;

import dev.velma.payments.Dashboard;
import dev.velma.payments.PaymentOccurrence;
import dev.velma.payments.ServiceLink;
import dev.velma.payments.ServiceMethod;
import dev.velma.payments.SettleMode;
import dev.velma.payments.domain.OccurrenceBucket;
import dev.velma.payments.domain.OccurrenceClassifier;
import dev.velma.payments.domain.OccurrenceFacts;
import dev.velma.tags.Tag;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;

/**
 * Chooses the stored payments the month view lists and builds their rows. A payment is listed when it belongs to
 * the selected month, or when it belongs to an earlier month and is still overdue or waiting for an invoice
 * (carried, exactly once). Open payments without any month are added to the view of today's month, last.
 */
final class MonthRows {

    private static final Comparator<LocalDate> NULLS_LAST = Comparator.nullsLast(Comparator.naturalOrder());

    private static final Comparator<Entry> BY_DATE = Comparator.comparing(
                    (Entry entry) -> entry.getEntity().getDueDate(), NULLS_LAST)
            .thenComparing(entry -> entry.getEntity().getExpectedDate(), NULLS_LAST)
            .thenComparing(entry -> entry.getEntity().getId());

    private MonthRows() {}

    /**
     * One listed payment. The month is null for a payment without any month; {@code payNow} means due or
     * overdue in the month of today or earlier, so it is in the settle queue.
     */
    @Getter(AccessLevel.PACKAGE)
    @RequiredArgsConstructor
    static final class Entry {

        private final PaymentOccurrenceEntity entity;

        private final OccurrenceBucket bucket;

        private final @Nullable YearMonth month;

        private final boolean carried;

        private final boolean payNow;

        private final boolean undated;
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

    /** The listed payments: dated ones by date, then the undated ones when the month is today's. */
    static List<Entry> listed(
            MonthQuery query, List<PaymentOccurrenceEntity> entities, List<PaymentOccurrenceEntity> undated) {
        List<Entry> entries = entities.stream()
                .map(entity -> entry(query, entity))
                .flatMap(Optional::stream)
                .sorted(BY_DATE)
                .collect(Collectors.toCollection(ArrayList::new));

        if (query.month().equals(query.todayMonth())) {
            for (PaymentOccurrenceEntity entity : undated) {
                entries.add(new Entry(entity, OccurrenceBucket.AWAITING_INVOICE, null, false, false, true));
            }
        }

        return entries;
    }

    private static Optional<Entry> entry(MonthQuery query, PaymentOccurrenceEntity entity) {
        OccurrenceFacts facts = factsOf(entity);
        YearMonth month = OccurrenceClassifier.dashboardMonth(facts).orElse(null);
        if (month == null) {
            return Optional.empty();
        }

        OccurrenceBucket bucket = OccurrenceClassifier.bucket(facts, query.today());
        boolean openDebt = bucket == OccurrenceBucket.OVERDUE || bucket == OccurrenceBucket.AWAITING_INVOICE;
        boolean carried = month.isBefore(query.month()) && openDebt;
        boolean listed = month.equals(query.month()) || carried;
        boolean owedNow = bucket == OccurrenceBucket.DUE || bucket == OccurrenceBucket.OVERDUE;
        boolean payNow = !month.isAfter(query.todayMonth()) && owedNow;
        var entry = new Entry(entity, bucket, month, carried, payNow, false);

        return listed ? Optional.of(entry) : Optional.empty();
    }

    /** The method shown on a payment: the settled one when paid, otherwise the chosen or the default one. */
    static @Nullable UUID methodIdOf(PaymentOccurrenceEntity entity, @Nullable PaymentServiceEntity service) {
        UUID inherited = service == null ? null : service.getDefaultMethodId();
        UUID chosen = entity.getChosenMethodId();
        UUID open = chosen != null ? chosen : inherited;

        return entity.getStatus().isPaid() ? entity.getSettledMethodId() : open;
    }

    static @Nullable Integer daysFromToday(@Nullable LocalDate date, LocalDate today) {
        return date == null ? null : (int) ChronoUnit.DAYS.between(today, date);
    }

    static Dashboard.Row row(Entry entry, ReadContext context, DisplayData display, LocalDate today) {
        PaymentOccurrenceEntity entity = entry.getEntity();
        PaymentServiceEntity service = context.service(entity.getServiceId());
        PaymentOccurrence occurrence = PaymentServiceMapper.toOccurrence(entity);
        List<Tag> tags = display.tagsOf(entity, service, context);
        UUID methodId = methodIdOf(entity, service);
        ServiceMethod method = display.method(methodId);
        ServiceLink link = service == null ? null : context.linkOf(service);
        SettleMode mode = service == null ? null : service.getSettleMode();
        var provider = service == null ? null : service.provider();
        String title = entity.getTitle() != null ? entity.getTitle() : service == null ? "" : service.getTitle();
        boolean overdue = OccurrenceClassifier.isOverdue(entity.getStatus(), entity.getDueDate(), today);
        Integer dueInDays = daysFromToday(entity.getDueDate(), today);

        return new Dashboard.Row(
                occurrence,
                title,
                link,
                mode,
                provider,
                overdue,
                entry.getBucket(),
                entry.isCarried(),
                entry.isPayNow(),
                entry.isUndated(),
                dueInDays,
                entry.getMonth(),
                tags,
                method);
    }
}
