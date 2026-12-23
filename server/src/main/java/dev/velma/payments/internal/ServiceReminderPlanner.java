package dev.velma.payments.internal;

import dev.velma.payments.domain.MissingInvoicePolicy;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.PlannedReminder;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ReminderPolicy;
import dev.velma.payments.domain.ReminderWindow;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Plans the reminders of one service in one transaction that holds the service row lock: every writer of
 * the service and of its occurrences takes the same lock before it cancels, so no delivery of an old state
 * survives a change. {@code DUE_SOON} of a period comes from the stored occurrence, or from the rhythm for
 * a period that is not stored yet; both give the same key, so materializing later never duplicates it.
 * An ended service gets no automatic reminder; "remind me later" always counts.
 */
@Component
@RequiredArgsConstructor
class ServiceReminderPlanner {

    private final PaymentServiceRepository services;

    private final PaymentOccurrenceRepository occurrences;

    private final ReminderDeliveries deliveries;

    /** Plans the service; returns how many deliveries were handed over, or 0 when the service is gone. */
    @Transactional
    int plan(UUID serviceId, ReminderContext context) {
        UUID person = context.person().value();
        Optional<PaymentServiceEntity> locked = services.findLockedByIdAndPersonId(serviceId, person);
        if (locked.isEmpty()) {
            return 0;
        }
        PaymentServiceEntity service = locked.get();
        boolean renewed = services.existsByRenewedFromIdAndPersonId(serviceId, person);
        List<PaymentOccurrenceEntity> stored = occurrences.findAllByServiceIdAndPersonId(serviceId, person);
        LocalDate end = service.generationEnd(renewed);
        boolean ended = service.getEndDate() != null && service.getEndDate().isBefore(context.today());
        int planned = 0;
        if (!ended) {
            planned += dueSoon(service, stored, end, context);
            planned += missingInvoice(service, stored, end, context);
            planned += serviceEnd(service, renewed, context);
        }
        for (PaymentOccurrenceEntity occurrence : stored) {
            planned += OccurrenceReminders.snooze(occurrence, service, deliveries, context);
        }
        return planned;
    }

    private int dueSoon(
            PaymentServiceEntity service,
            List<PaymentOccurrenceEntity> stored,
            @Nullable LocalDate end,
            ReminderContext context) {
        OptionalInt days = ReminderPolicy.resolveDays(
                context.settings().dueSoon(), service.reminders().dueSoon());
        if (days.isEmpty()) {
            return 0;
        }
        int n = days.getAsInt();
        Set<LocalDate> storedPeriods = new HashSet<>();
        int planned = 0;
        for (PaymentOccurrenceEntity occurrence : stored) {
            LocalDate period = occurrence.getExpectedDate();
            if (period != null) {
                storedPeriods.add(period);
            }
            LocalDate due = occurrence.getDueDate();
            if (occurrence.getStatus() != PaymentStatus.EXPECTED || due == null) {
                continue;
            }
            PlannedReminder reminder = period == null
                    ? ReminderPolicy.dueSoonOffSchedule(occurrence.getId(), due, n)
                    : ReminderPolicy.dueSoon(service.getId(), period, due, n);
            planned += deliveries.schedule(
                    context,
                    reminder,
                    ReminderMessages.keyOf(ReminderKind.DUE_SOON),
                    ReminderMessages.parameters(
                            OccurrenceReminders.titleOf(occurrence, service),
                            occurrence.getAmount(),
                            occurrence.getCurrency(),
                            due),
                    ReminderMessages.occurrenceUrl(occurrence.getId()));
        }
        var window = new ReminderWindow(context.today(), context.horizonDays(), n);
        for (PlannedReminder reminder :
                ReminderPolicy.dueSoonFromSchedule(service.rule(), service.getId(), end, window)) {
            LocalDate due = reminder.sendDate().plusDays(n);
            if (storedPeriods.contains(due)) {
                continue;
            }
            planned += deliveries.schedule(
                    context,
                    reminder,
                    ReminderMessages.keyOf(ReminderKind.DUE_SOON),
                    ReminderMessages.parameters(
                            service.getTitle(), service.getDefaultAmount(), service.getCurrency(), due),
                    ReminderMessages.serviceUrl(service.getId()));
        }
        return planned;
    }

    private int missingInvoice(
            PaymentServiceEntity service,
            List<PaymentOccurrenceEntity> stored,
            @Nullable LocalDate end,
            ReminderContext context) {
        OptionalInt days = ReminderPolicy.resolveDays(
                context.settings().missingInvoice(), service.reminders().missingInvoice());
        if (days.isEmpty() || service.getVariant().hasDueDate()) {
            return 0;
        }
        int n = days.getAsInt();
        Map<LocalDate, PaymentStatus> statuses = new HashMap<>();
        Map<YearMonth, UUID> firstWaiting = new HashMap<>();
        for (PaymentOccurrenceEntity occurrence : stored) {
            LocalDate period = occurrence.getExpectedDate();
            if (period != null) {
                statuses.put(period, occurrence.getStatus());
                if (occurrence.getStatus() == PaymentStatus.AWAITING_INVOICE) {
                    firstWaiting.merge(YearMonth.from(period), occurrence.getId(), (a, b) -> a);
                }
            }
        }
        YearMonth first = YearMonth.from(context.today().minusDays(1L + n));
        YearMonth last = YearMonth.from(context.today().plusDays((long) context.horizonDays() - n));
        int planned = 0;
        for (YearMonth month = first; !month.isAfter(last); month = month.plusMonths(1)) {
            if (!MissingInvoicePolicy.monthWaits(service.rule(), end, month, statuses)) {
                continue;
            }
            UUID waiting = firstWaiting.get(month);
            String url = waiting == null
                    ? ReminderMessages.serviceUrl(service.getId())
                    : ReminderMessages.occurrenceUrl(waiting);
            planned += deliveries.schedule(
                    context,
                    ReminderPolicy.missingInvoice(service.getId(), month.atDay(1), n),
                    ReminderMessages.keyOf(ReminderKind.MISSING_INVOICE),
                    ReminderMessages.parameters(service.getTitle(), null, null, month),
                    url);
        }
        return planned;
    }

    private int serviceEnd(PaymentServiceEntity service, boolean renewed, ReminderContext context) {
        LocalDate end = service.getEndDate();
        OptionalInt days = ReminderPolicy.resolveDays(
                context.settings().serviceEnd(), service.reminders().serviceEnd());
        if (end == null || renewed || days.isEmpty()) {
            return 0;
        }
        return deliveries.schedule(
                context,
                ReminderPolicy.serviceEnd(service.getId(), end, days.getAsInt()),
                ReminderMessages.keyOf(ReminderKind.SERVICE_END),
                ReminderMessages.parameters(service.getTitle(), null, null, end),
                ReminderMessages.serviceUrl(service.getId()));
    }
}
