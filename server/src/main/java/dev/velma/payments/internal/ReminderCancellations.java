package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.notifications.NotificationService;
import dev.velma.payments.OccurrenceOrigin;
import dev.velma.payments.domain.MissingInvoicePolicy;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ReminderPolicy;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * Cancels the pending deliveries that a state change made pointless, by the narrowest key prefix, in the
 * transaction of the change (the caller's transaction must be active, and a writer of a service or of an
 * occurrence already holds the lock of its service, so the planner cannot add a delivery of the old state
 * meanwhile). Deliveries already sent stay. The prefixes come only from {@link ReminderPolicy}; the next
 * planning run creates what still applies.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class ReminderCancellations {

    private final NotificationService notifications;

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentServiceRepository services;

    /**
     * An occurrence was settled or skipped: its {@code DUE_SOON}, its "remind me later" and, when it waited for
     * an invoice, the {@code MISSING_INVOICE} of its month unless another period of that month still waits.
     * Call it after the new state is flushed.
     */
    void occurrenceClosed(
            PersonId owner, PaymentOccurrenceEntity occurrence, PaymentServiceEntity service, PaymentStatus before) {
        dueSoonOf(owner, occurrence);
        snoozeOf(owner, occurrence.getId());
        if (before == PaymentStatus.AWAITING_INVOICE) {
            missingInvoiceMonthOf(owner, occurrence, service);
        }
    }

    /** A settled occurrence of a service, or a one-off payment when {@code service} is {@code null}. */
    void afterSettle(
            PersonId owner,
            PaymentOccurrenceEntity occurrence,
            @Nullable PaymentServiceEntity service,
            PaymentStatus before) {
        if (service == null) {
            dueSoonOf(owner, occurrence);
            snoozeOf(owner, occurrence.getId());
        } else {
            occurrenceClosed(owner, occurrence, service, before);
        }
    }

    /** The pending "remind me later" delivery of the occurrence, whatever its day. */
    void snoozeOf(PersonId owner, UUID occurrenceId) {
        cancel(owner, ReminderPolicy.occurrencePrefix(ReminderKind.USER_SNOOZE, occurrenceId));
    }

    /** The pending {@code DUE_SOON} of the occurrence: of its period, or of the occurrence itself off schedule. */
    void dueSoonOf(PersonId owner, PaymentOccurrenceEntity occurrence) {
        UUID serviceId = occurrence.getServiceId();
        LocalDate period = occurrence.getExpectedDate();
        if (occurrence.getOrigin() == OccurrenceOrigin.SCHEDULE && serviceId != null && period != null) {
            cancel(owner, ReminderPolicy.dueSoonPeriodPrefix(serviceId, period));
        } else {
            UUID occurrenceId = occurrence.getId();
            cancel(owner, ReminderPolicy.occurrencePrefix(ReminderKind.DUE_SOON, occurrenceId));
        }
    }

    /**
     * Cancels the {@code MISSING_INVOICE} of the month of a scheduled occurrence unless another period of that
     * month still waits for its invoice. Read after the change is flushed.
     */
    void missingInvoiceMonthOf(PersonId owner, PaymentOccurrenceEntity occurrence, PaymentServiceEntity service) {
        LocalDate period = occurrence.getExpectedDate();
        if (occurrence.getOrigin() != OccurrenceOrigin.SCHEDULE || period == null) {
            return;
        }

        YearMonth month = YearMonth.from(period);
        Map<LocalDate, PaymentStatus> statuses = new HashMap<>();
        for (PeriodStatus row : occurrences.periodStatuses(service.getId())) {
            statuses.put(row.period(), row.status());
        }

        boolean renewed = services.existsByRenewedFromIdAndPersonId(service.getId(), service.getPersonId());
        if (!MissingInvoicePolicy.monthWaits(service.rule(), service.generationEnd(renewed), month, statuses)) {
            String prefix = ReminderPolicy.servicePrefix(ReminderKind.MISSING_INVOICE, service.getId());
            cancel(owner, prefix + month);
        }
    }

    /**
     * Cancels the pending deliveries of the given kinds of a service; {@code DUE_SOON} also covers the
     * additional payments of the service.
     */
    void serviceKinds(PersonId owner, UUID serviceId, Collection<ReminderKind> kinds) {
        for (ReminderKind kind : kinds) {
            cancel(owner, ReminderPolicy.servicePrefix(kind, serviceId));
            if (kind == ReminderKind.DUE_SOON) {
                for (PaymentOccurrenceEntity extra : occurrences.findReminderOwners(serviceId)) {
                    if (extra.getOrigin() == OccurrenceOrigin.ADDITIONAL) {
                        dueSoonOf(owner, extra);
                    }
                }
            }
        }
    }

    /** Everything pending of a service that goes away: its three kinds and the reminders of its occurrences. */
    void serviceRemoved(PersonId owner, UUID serviceId) {
        serviceKinds(
                owner,
                serviceId,
                java.util.List.of(ReminderKind.DUE_SOON, ReminderKind.MISSING_INVOICE, ReminderKind.SERVICE_END));

        for (PaymentOccurrenceEntity occurrence : occurrences.findReminderOwners(serviceId)) {
            snoozeOf(owner, occurrence.getId());
        }
    }

    /** The pending expiry reminder of a card. */
    void card(PersonId owner, UUID methodId) {
        cancel(owner, ReminderPolicy.cardExpiryPrefix(methodId));
    }

    /** Every pending {@code DUE_SOON} of occurrences outside the schedule of the person. */
    void offScheduleDueSoon(PersonId owner) {
        cancel(owner, ReminderPolicy.offSchedulePrefix(ReminderKind.DUE_SOON));
    }

    void cancel(PersonId owner, String prefix) {
        int removed = notifications.cancel(owner, prefix);
        if (removed > 0) {
            log.info(
                    "Cancelled {} pending payment reminders with prefix {} of person {}.",
                    removed,
                    prefix,
                    owner.value());
        }
    }
}
