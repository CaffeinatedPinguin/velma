package dev.velma.payments.internal;

import dev.velma.files.FileService;
import dev.velma.identity.PersonId;
import dev.velma.payments.OccurrenceCorrection;
import dev.velma.payments.OccurrenceOrigin;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentOccurrence;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.web.ApiException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The edits of an existing occurrence under its locks: the day of "remind me later", the correction of the
 * amount, currency, due date and note, and the deletion of a one-off payment. A change of what a reminder
 * shows, or of when it goes out, cancels the pending deliveries in the same transaction.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class OccurrenceEdits {

    private static final String AMOUNT_POINTER = "/amount";

    private static final String CURRENCY_POINTER = "/currency";

    private final PaymentOccurrenceRepository occurrences;

    private final OccurrenceLocks locks;

    private final PaymentAttachmentStore attachments;

    private final ReminderCancellations cancellations;

    private final FileService files;

    private final OccurrenceMethods methods;

    /** Sets the day of "remind me later" on an open occurrence and replaces its pending delivery. */
    @Transactional
    void setReminder(PersonId owner, UUID id, LocalDate date) {
        OccurrenceRoute route = locks.routeOf(owner, id);
        locks.lockServiceOf(owner, route);
        PaymentOccurrenceEntity occurrence = locks.lockOccurrence(owner, id);
        if (occurrence.getStatus().isSettled()) {
            log.debug("Rejected a snooze: payment {} is already settled.", id);
            throw PaymentError.OCCURRENCE_ALREADY_SETTLED.exception();
        }

        occurrence.remindOn(date);
        occurrences.flush();
        cancellations.snoozeOf(owner, id);
    }

    /** Clears "remind me later" and cancels its pending delivery; a settled occurrence has none left. */
    @Transactional
    void clearReminder(PersonId owner, UUID id) {
        OccurrenceRoute route = locks.routeOf(owner, id);
        locks.lockServiceOf(owner, route);
        PaymentOccurrenceEntity occurrence = locks.lockOccurrence(owner, id);
        occurrence.remindOn(null);
        occurrences.flush();
        cancellations.snoozeOf(owner, id);
    }

    /**
     * Corrects the amount, currency, due date and note. The period of a scheduled occurrence never moves,
     * so the rhythm of the service is untouched. A paid occurrence keeps an amount; a closed one keeps its
     * state, an open one follows its due date. A change of what a reminder shows cancels the pending ones.
     */
    @Transactional
    PaymentOccurrence correct(PersonId owner, UUID id, OccurrenceCorrection correction) {
        OccurrenceRoute route = locks.routeOf(owner, id);
        PaymentServiceEntity service = locks.lockServiceOf(owner, route);
        PaymentOccurrenceEntity occurrence = locks.lockOccurrence(owner, id);
        BigDecimal amount = OccurrenceFields.normalized(correction.amount());
        if (amount == null && occurrence.getStatus() == PaymentStatus.PAID_MANUAL) {
            log.debug("Rejected a correction of payment {}: a paid payment needs an amount.", id);
            throw ApiException.atField(PaymentError.OCCURRENCE_AMOUNT_REQUIRED, AMOUNT_POINTER);
        }

        String currency = currencyOf(correction, occurrence, service, amount);
        PaymentStatus before = occurrence.getStatus();
        boolean changed = differs(occurrence, correction.dueDate(), amount, currency);
        occurrence.correct(amount, currency, correction.dueDate(), correction.note());
        occurrences.flush();
        if (changed && !occurrence.getStatus().isSettled()) {
            cancelStale(owner, occurrence, service, before);
        }

        return PaymentServiceMapper.toOccurrence(occurrence);
    }

    private static @Nullable String currencyOf(
            OccurrenceCorrection correction,
            PaymentOccurrenceEntity occurrence,
            @Nullable PaymentServiceEntity service,
            @Nullable BigDecimal amount) {
        String currency = correction.currency() != null ? correction.currency() : occurrence.getCurrency();
        if (currency == null && amount != null && service != null) {
            currency = service.getCurrency();
        }

        if (amount != null && currency == null) {
            log.debug("Rejected a correction: an amount needs a currency.");
            throw ApiException.atField(PaymentError.OCCURRENCE_CURRENCY_REQUIRED, CURRENCY_POINTER);
        }

        return currency;
    }

    private static boolean differs(
            PaymentOccurrenceEntity occurrence,
            @Nullable LocalDate dueDate,
            @Nullable BigDecimal amount,
            @Nullable String currency) {
        return !Objects.equals(occurrence.getDueDate(), dueDate)
                || !Objects.equals(occurrence.getAmount(), amount)
                || !Objects.equals(occurrence.getCurrency(), currency);
    }

    private void cancelStale(
            PersonId owner,
            PaymentOccurrenceEntity occurrence,
            @Nullable PaymentServiceEntity service,
            PaymentStatus before) {
        cancellations.dueSoonOf(owner, occurrence);
        cancellations.snoozeOf(owner, occurrence.getId());
        if (before == PaymentStatus.AWAITING_INVOICE && service != null) {
            cancellations.missingInvoiceMonthOf(owner, occurrence, service);
        }
    }

    /** Deletes a one-off payment with its tag assignments; every other occurrence answers 409. */
    @Transactional
    void delete(PersonId owner, UUID id) {
        PaymentOccurrenceEntity occurrence = locks.lockOccurrence(owner, id);
        if (occurrence.getOrigin() != OccurrenceOrigin.ONE_OFF) {
            log.debug("Rejected a delete: payment {} is not a one-off payment.", id);
            throw PaymentError.OCCURRENCE_NOT_ONE_OFF.exception();
        }

        cancellations.dueSoonOf(owner, occurrence);
        cancellations.snoozeOf(owner, id);
        files.detachAll(owner, attachments.fileIdsOfOccurrence(id));
        occurrences.delete(occurrence);
        occurrences.flush();
    }

    /**
     * Opens a paid or skipped occurrence again; a single-use card this settlement retired comes back to the
     * choice, a card the person retired or deleted does not.
     */
    Optional<PaymentOccurrence> reopen(PersonId owner, UUID id) {
        OccurrenceRoute route = locks.routeOf(owner, id);
        UUID settledWith = route.settledMethodId();
        PaymentMethodEntity method = settledWith == null ? null : methods.lock(owner, settledWith, false);
        locks.lockServiceOf(owner, route);
        PaymentOccurrenceEntity occurrence = locks.lockOccurrence(owner, id);
        Optional<PaymentOccurrence> reopened = Optional.empty();
        if (Objects.equals(occurrence.getSettledMethodId(), settledWith)) {
            if (!occurrence.getStatus().isSettled()) {
                log.debug("Rejected a reopen: payment {} is not settled.", id);
                throw PaymentError.OCCURRENCE_NOT_SETTLED.exception();
            }

            if (method != null) {
                method.restoreIfSpent();
            }

            occurrence.reopen();
            occurrences.flush();
            reopened = Optional.of(PaymentServiceMapper.toOccurrence(occurrence));
        }

        return reopened;
    }
}
