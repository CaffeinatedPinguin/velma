package dev.velma.payments;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.payments.domain.PaymentAmounts;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.internal.AutoSettler;
import dev.velma.payments.internal.OccurrenceStore;
import dev.velma.payments.internal.OccurrenceViews;
import dev.velma.web.ApiException;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/**
 * The public operations on the occurrences of one person: one-off and additional payments, settling,
 * skipping, reopening, correcting, deleting and the details a screen shows. "Today" is the day in the
 * zone of the person, read from the {@link Clock}.
 *
 * <p>{@link #autoSettle} is not an endpoint: only the dashboard read and the background task call it.
 *
 * <p>What a correction may change: the amount, currency, due date and note, never the period, the title,
 * the state, the moment of payment or the method. The same fields are correctable on a paid, auto-settled
 * or skipped occurrence (the details screen offers "Edit" on them too), with two limits: a paid occurrence
 * keeps an amount, and a closed occurrence keeps its state whatever its due date becomes.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OccurrenceService {

    private static final String TITLE_POINTER = "/title";

    private static final String AMOUNT_POINTER = "/amount";

    private static final String CURRENCY_POINTER = "/currency";

    private static final String DUE_DATE_POINTER = "/dueDate";

    private static final String PAID_AT_POINTER = "/paidAt";

    private final OccurrenceStore store;

    private final OccurrenceViews views;

    private final AutoSettler autoSettler;

    private final ProfileService profiles;

    private final Clock clock;

    /** The details of the occurrence of the person, or a not-found error. */
    public OccurrenceDetails get(PersonId person, UUID id) {
        return views.of(person, id, today(person));
    }

    /** Adds a one-off payment: no service, its own tags, optionally a due date and a chosen method. */
    public OccurrenceDetails createOneOff(PersonId person, OccurrenceDraft draft, List<UUID> tagIds) {
        requireValid(draft);
        PaymentOccurrence created = store.createOneOff(person, draft, tagIds);
        log.info("Created one-off payment {} of person {}.", created.id(), person.value());

        return get(person, created.id());
    }

    /** Adds a payment of a service outside its rhythm; it shows the tags of the service. */
    public OccurrenceDetails createAdditional(PersonId person, UUID serviceId, OccurrenceDraft draft) {
        requireValid(draft);
        PaymentOccurrence created = store.createAdditional(person, serviceId, draft);
        log.info("Created additional payment {} of service {} of person {}.", created.id(), serviceId, person.value());

        return get(person, created.id());
    }

    /**
     * Settles by hand as paid or skipped. An occurrence that is already paid or skipped (also the one the
     * automatic settling just won) answers 409 {@code OCCURRENCE_ALREADY_SETTLED} and stays as it was.
     */
    public OccurrenceDetails settle(PersonId person, UUID id, SettleCommand command) {
        requireValidSettlement(command);
        store.settle(person, id, command, clock.instant());
        log.info("Settled payment {} of person {} as {}.", id, person.value(), command.target());

        return get(person, id);
    }

    /**
     * "Remind me later": sets the day of a reminder on an open payment. The day cannot be before today in the
     * zone of the person (400 {@code REMINDER_DATE_IN_PAST}); a paid or skipped payment answers 409. A new day
     * replaces the old one and its pending delivery.
     */
    public OccurrenceDetails remindLater(PersonId person, UUID id, LocalDate date) {
        requireDateInRange(date, "/date");
        if (date.isBefore(today(person))) {
            log.debug("Rejected a payment reminder of person {}: the date is in the past.", person.value());
            throw ApiException.atField(PaymentError.REMINDER_DATE_IN_PAST, "/date");
        }

        store.setReminder(person, id, date);
        log.info("Snoozed the reminder of payment {} of person {}.", id, person.value());

        return get(person, id);
    }

    /** Removes "remind me later" and its pending delivery; a payment without one stays as it is. */
    public OccurrenceDetails cancelReminder(PersonId person, UUID id) {
        store.clearReminder(person, id);
        log.info("Cancelled the snoozed reminder of payment {} of person {}.", id, person.value());

        return get(person, id);
    }

    /** Opens a paid or skipped occurrence again; any other state answers 409. */
    public OccurrenceDetails reopen(PersonId person, UUID id) {
        store.reopen(person, id);
        log.info("Reopened payment {} of person {}.", id, person.value());

        return get(person, id);
    }

    /** Corrects the amount, currency, due date and note; the rhythm of the service never moves. */
    public OccurrenceDetails correct(PersonId person, UUID id, OccurrenceCorrection correction) {
        requireValidAmount(correction.amount());
        requireValidCurrency(correction.currency());
        requireDateInRange(correction.dueDate());
        store.correct(person, id, correction);
        log.info("Corrected payment {} of person {}.", id, person.value());

        return get(person, id);
    }

    /** Deletes a one-off payment; every other occurrence answers 409. */
    public void delete(PersonId person, UUID id) {
        store.delete(person, id);
        log.info("Deleted payment {} of person {}.", id, person.value());
    }

    /**
     * Settles the due occurrences of the person's {@code AUTO} services: {@code EXPECTED} with a due date of
     * today or earlier. The dashboard calls it before it reads and the hourly task calls it per person; it is
     * safe to run on several instances at once and with a request of the person, because every row is
     * settled under its row lock after its state, due date and settle mode are checked again. The amount
     * stays as it was, also when unknown. The payment is recorded at the start of the due day in the zone of
     * the person, with the method chosen on the occurrence or else the default of the service; a retired
     * method stays valid history, and a single-use card that another payment already used is left out.
     * One run settles at most {@code velma.payments.auto-settle-batch-size} rows; {@code more} tells the
     * caller to run again. Generate the periods that have come first (see
     * {@link PaymentServiceCatalog#materialize}).
     */
    public AutoSettleResult autoSettle(PersonId person) {
        ZoneId zone = profiles.effectiveZone(person);
        LocalDate today = clock.instant().atZone(zone).toLocalDate();

        return autoSettler.settleDue(person, today, zone);
    }

    private LocalDate today(PersonId person) {
        return clock.instant().atZone(profiles.effectiveZone(person)).toLocalDate();
    }

    private static void requireValid(OccurrenceDraft draft) {
        if (!PaymentLimits.isValidTitle(draft.title())) {
            log.debug("Rejected a payment draft: the title is blank or too long.");
            throw ApiException.atField(PaymentError.OCCURRENCE_TITLE_INVALID, TITLE_POINTER);
        }

        requireValidAmount(draft.amount());
        requireValidCurrency(draft.currency());
        requireDateInRange(draft.dueDate());
    }

    private static void requireValidSettlement(SettleCommand command) {
        if (command.target() == PaymentStatus.PAID_MANUAL) {
            requireValidAmount(command.amount());
            requireValidCurrency(command.currency());
        }

        Instant paidAt = command.paidAt();
        if (paidAt != null) {
            int year = paidAt.atZone(ZoneOffset.UTC).getYear();
            if (year < PaymentLimits.DATE_MIN_YEAR || year > PaymentLimits.DATE_MAX_YEAR) {
                log.debug("Rejected a settlement: the payment moment is out of range.");
                throw ApiException.atField(PaymentError.OCCURRENCE_MOMENT_OUT_OF_RANGE, PAID_AT_POINTER);
            }
        }
    }

    private static void requireValidAmount(@Nullable BigDecimal amount) {
        if (amount != null && !PaymentAmounts.isValid(amount)) {
            log.debug("Rejected a payment amount: the scale or the magnitude is out of range.");
            throw ApiException.atField(PaymentError.OCCURRENCE_AMOUNT_INVALID, AMOUNT_POINTER);
        }
    }

    private static void requireValidCurrency(@Nullable String currency) {
        if (currency != null && !PaymentAmounts.isCurrencyCode(currency)) {
            log.debug("Rejected a payment currency: it is not a three-letter code.");
            throw ApiException.atField(PaymentError.OCCURRENCE_CURRENCY_REQUIRED, CURRENCY_POINTER);
        }
    }

    private static void requireDateInRange(@Nullable LocalDate date) {
        requireDateInRange(date, DUE_DATE_POINTER);
    }

    private static void requireDateInRange(@Nullable LocalDate date, String pointer) {
        if (date != null
                && (date.getYear() < PaymentLimits.DATE_MIN_YEAR || date.getYear() > PaymentLimits.DATE_MAX_YEAR)) {
            log.debug("Rejected a payment date at {}: the year is out of range.", pointer);
            throw ApiException.atField(PaymentError.PAYMENT_DATE_OUT_OF_RANGE, pointer);
        }
    }
}
