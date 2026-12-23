package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.OccurrenceCorrection;
import dev.velma.payments.OccurrenceDraft;
import dev.velma.payments.PaymentOccurrence;
import dev.velma.payments.SettleCommand;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * The persistence steps of the occurrences: adding, settling, skipping, reopening, correcting and deleting.
 * Every write is its own transaction and decides only on what it reads under the row locks, taken in the
 * order of ADR 0003: the method, then the service, then the occurrence. A one-off payment locks only its
 * method and its own row. The first write wins: a settlement of an occurrence that is already closed
 * changes nothing and answers 409. The work lives in {@link OccurrenceCreation}, {@link OccurrenceSettlement}
 * and {@link OccurrenceEdits}.
 */
@Component
@RequiredArgsConstructor
public class OccurrenceStore {

    private final OccurrenceCreation creation;

    private final OccurrenceSettlement settlement;

    private final OccurrenceAutoSettlement autoSettlement;

    private final OccurrenceEdits edits;

    private final OccurrenceTransactions transactions;

    /** Adds a one-off payment with its tags. */
    public PaymentOccurrence createOneOff(PersonId owner, OccurrenceDraft draft, List<UUID> tagIds) {
        return creation.createOneOff(owner, draft, tagIds);
    }

    /** Adds a payment outside the rhythm of a service; it shows the tags of the service. */
    public PaymentOccurrence createAdditional(PersonId owner, UUID serviceId, OccurrenceDraft draft) {
        return creation.createAdditional(owner, serviceId, draft);
    }

    /**
     * Settles by hand: paid with an amount (zero is valid) and a currency, or skipped. The occurrence is read
     * under its lock, so a settlement that lost a race to the automatic one or to another request answers
     * 409 {@code OCCURRENCE_ALREADY_SETTLED} and changes nothing. A single-use card is retired in this same
     * transaction.
     */
    public PaymentOccurrence settle(PersonId owner, UUID id, SettleCommand command, Instant now) {
        return transactions.retrying(() -> settlement.settle(owner, id, command, now));
    }

    /**
     * Settles an {@code EXPECTED} occurrence of an {@code AUTO} service for velma. Returns {@code true} when
     * the occurrence was settled and {@code false} when someone else got there first or the row no longer
     * qualifies. The payment is recorded at the start of the due day in the zone of the person.
     */
    boolean autoSettle(PersonId owner, UUID id, LocalDate today, ZoneId zone) {
        return transactions.retrying(() -> autoSettlement.autoSettle(owner, id, today, zone));
    }

    /**
     * Opens a paid or skipped occurrence again: {@code EXPECTED} with a due date, {@code AWAITING_INVOICE}
     * without; the known amount stays. A single-use card that this settlement retired comes back to the
     * choice; a card the person retired or deleted does not.
     */
    public PaymentOccurrence reopen(PersonId owner, UUID id) {
        return transactions.retrying(() -> edits.reopen(owner, id));
    }

    /** Sets the day of "remind me later" on an open occurrence and replaces its pending delivery. */
    public void setReminder(PersonId owner, UUID id, LocalDate date) {
        edits.setReminder(owner, id, date);
    }

    /** Clears "remind me later" and cancels its pending delivery. */
    public void clearReminder(PersonId owner, UUID id) {
        edits.clearReminder(owner, id);
    }

    /** Corrects the amount, currency, due date and note. */
    public PaymentOccurrence correct(PersonId owner, UUID id, OccurrenceCorrection correction) {
        return edits.correct(owner, id, correction);
    }

    /** Deletes a one-off payment with its tag assignments; every other occurrence answers 409. */
    public void delete(PersonId owner, UUID id) {
        edits.delete(owner, id);
    }
}
