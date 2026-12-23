package dev.velma.payments.internal;

import dev.velma.payments.domain.MissingInvoicePolicy;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.PlannedReminder;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.payments.domain.ReminderPolicy;
import dev.velma.payments.domain.ReminderSetting;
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

        return locked.isPresent() ? planLocked(locked.get(), context) : 0;
    }

    private int planLocked(PaymentServiceEntity service, ReminderContext context) {
        UUID person = context.person().value();
        boolean renewed = services.existsByRenewedFromIdAndPersonId(service.getId(), person);
        List<PaymentOccurrenceEntity> stored = occurrences.findAllByServiceIdAndPersonId(service.getId(), person);
        LocalDate endDate = service.getEndDate();
        boolean ended = endDate != null && endDate.isBefore(context.today());
        int planned = 0;
        if (!ended) {
            var view = new ServiceView(service, stored, service.generationEnd(renewed), renewed);
            planned += dueSoon(view, context);
            planned += missingInvoice(view, context);
            planned += serviceEnd(view, context);
        }

        for (PaymentOccurrenceEntity occurrence : stored) {
            planned += OccurrenceReminders.snooze(occurrence, service, deliveries, context);
        }

        return planned;
    }

    private int dueSoon(ServiceView view, ReminderContext context) {
        PaymentServiceEntity service = view.service;
        ReminderSetting setting = context.settings().dueSoon();
        ReminderOverride override = service.reminders().dueSoon();
        OptionalInt days = ReminderPolicy.resolveDays(setting, override);

        return days.isPresent() ? dueSoonWith(view, days.getAsInt(), context) : 0;
    }

    private int dueSoonWith(ServiceView view, int days, ReminderContext context) {
        PaymentServiceEntity service = view.service;
        Set<LocalDate> storedPeriods = new HashSet<>();
        int planned = 0;
        for (PaymentOccurrenceEntity occurrence : view.stored) {
            LocalDate period = occurrence.getExpectedDate();
            if (period != null) {
                storedPeriods.add(period);
            }

            planned += storedDueSoon(service, occurrence, days, context);
        }

        var window = new ReminderWindow(context.today(), context.horizonDays(), days);
        var rule = service.rule();
        UUID id = service.getId();
        for (PlannedReminder reminder : ReminderPolicy.dueSoonFromSchedule(rule, id, view.end, window)) {
            LocalDate due = reminder.sendDate().plusDays(days);
            if (!storedPeriods.contains(due)) {
                String url = ReminderMessages.serviceUrl(id);
                var text = new ReminderText(
                        ReminderKind.DUE_SOON,
                        service.getTitle(),
                        service.getDefaultAmount(),
                        service.getCurrency(),
                        due,
                        url);

                planned += deliveries.schedule(context, reminder, text);
            }
        }

        return planned;
    }

    private int storedDueSoon(
            PaymentServiceEntity service, PaymentOccurrenceEntity occurrence, int days, ReminderContext context) {
        LocalDate period = occurrence.getExpectedDate();
        LocalDate due = occurrence.getDueDate();
        int planned = 0;
        if (occurrence.getStatus() == PaymentStatus.EXPECTED && due != null) {
            UUID occurrenceId = occurrence.getId();
            PlannedReminder reminder = period == null
                    ? ReminderPolicy.dueSoonOffSchedule(occurrenceId, due, days)
                    : ReminderPolicy.dueSoon(service.getId(), period, due, days);

            ReminderText text = OccurrenceReminders.textOf(occurrence, service, ReminderKind.DUE_SOON);
            planned = deliveries.schedule(context, reminder, text);
        }

        return planned;
    }

    private int missingInvoice(ServiceView view, ReminderContext context) {
        PaymentServiceEntity service = view.service;
        ReminderSetting setting = context.settings().missingInvoice();
        ReminderOverride override = service.reminders().missingInvoice();
        OptionalInt days = ReminderPolicy.resolveDays(setting, override);
        boolean applies = days.isPresent() && !service.getVariant().hasDueDate();

        return applies ? missingInvoiceWith(view, days.getAsInt(), context) : 0;
    }

    private int missingInvoiceWith(ServiceView view, int days, ReminderContext context) {
        PaymentServiceEntity service = view.service;
        Map<LocalDate, PaymentStatus> statuses = new HashMap<>();
        Map<YearMonth, UUID> firstWaiting = new HashMap<>();
        for (PaymentOccurrenceEntity occurrence : view.stored) {
            LocalDate period = occurrence.getExpectedDate();
            if (period != null) {
                statuses.put(period, occurrence.getStatus());
                if (occurrence.getStatus() == PaymentStatus.AWAITING_INVOICE) {
                    firstWaiting.merge(YearMonth.from(period), occurrence.getId(), (first, second) -> first);
                }
            }
        }

        LocalDate earliest = context.today().minusDays(1L + days);
        LocalDate latest = context.today().plusDays((long) context.horizonDays() - days);
        int planned = 0;
        YearMonth last = YearMonth.from(latest);
        for (YearMonth month = YearMonth.from(earliest); !month.isAfter(last); month = month.plusMonths(1)) {
            if (MissingInvoicePolicy.monthWaits(service.rule(), view.end, month, statuses)) {
                var target = new MissingMonth(month, firstWaiting.get(month), days);
                planned += scheduleMissing(service, target, context);
            }
        }

        return planned;
    }

    /** A month that waits for its invoice: the occurrence to open, if one is stored, and the days of the reminder. */
    private record MissingMonth(YearMonth month, @Nullable UUID waiting, int days) {}

    private int scheduleMissing(PaymentServiceEntity service, MissingMonth target, ReminderContext context) {
        YearMonth month = target.month();
        UUID waiting = target.waiting();
        int days = target.days();
        UUID id = service.getId();
        String url = waiting == null ? ReminderMessages.serviceUrl(id) : ReminderMessages.occurrenceUrl(waiting);
        PlannedReminder reminder = ReminderPolicy.missingInvoice(id, month.atDay(1), days);
        var text = new ReminderText(ReminderKind.MISSING_INVOICE, service.getTitle(), null, null, month, url);

        return deliveries.schedule(context, reminder, text);
    }

    private int serviceEnd(ServiceView view, ReminderContext context) {
        PaymentServiceEntity service = view.service;
        LocalDate end = service.getEndDate();
        ReminderSetting setting = context.settings().serviceEnd();
        ReminderOverride override = service.reminders().serviceEnd();
        OptionalInt days = ReminderPolicy.resolveDays(setting, override);
        int planned = 0;
        if (end != null && !view.renewed && days.isPresent()) {
            UUID id = service.getId();
            PlannedReminder reminder = ReminderPolicy.serviceEnd(id, end, days.getAsInt());
            String url = ReminderMessages.serviceUrl(id);
            var text = new ReminderText(ReminderKind.SERVICE_END, service.getTitle(), null, null, end, url);
            planned = deliveries.schedule(context, reminder, text);
        }

        return planned;
    }

    /** The locked service with its stored occurrences, the last day periods exist for and whether it was renewed. */
    private static final class ServiceView {

        private final PaymentServiceEntity service;

        private final List<PaymentOccurrenceEntity> stored;

        private final @Nullable LocalDate end;

        private final boolean renewed;

        private ServiceView(
                PaymentServiceEntity service,
                List<PaymentOccurrenceEntity> stored,
                @Nullable LocalDate end,
                boolean renewed) {
            this.service = service;
            this.stored = stored;
            this.end = end;
            this.renewed = renewed;
        }
    }
}
