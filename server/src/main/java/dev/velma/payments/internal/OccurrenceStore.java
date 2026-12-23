package dev.velma.payments.internal;

import dev.velma.files.FileService;
import dev.velma.identity.PersonId;
import dev.velma.payments.OccurrenceCorrection;
import dev.velma.payments.OccurrenceDraft;
import dev.velma.payments.OccurrenceOrigin;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentOccurrence;
import dev.velma.payments.SettleCommand;
import dev.velma.payments.SettleMode;
import dev.velma.payments.domain.ManualPayment;
import dev.velma.payments.domain.PaymentAmounts;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.SettlePolicy;
import dev.velma.payments.domain.SettleViolation;
import dev.velma.tags.TagService;
import dev.velma.web.ApiException;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The persistence steps of the occurrences: adding, settling, skipping, reopening, correcting and deleting.
 * Every write is its own transaction and decides only on what it reads under the row locks, taken in the
 * order of ADR 0003: the method, then the service, then the occurrence. A one-off payment locks only its
 * method and its own row. The first write wins: a settlement of an occurrence that is already closed
 * changes nothing and answers 409.
 */
@Component
@RequiredArgsConstructor
public class OccurrenceStore {

    private static final String METHOD_POINTER = "/methodId";

    private static final String AMOUNT_POINTER = "/amount";

    private static final String CURRENCY_POINTER = "/currency";

    private static final String STATUS_POINTER = "/status";

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentOccurrenceTagRepository occurrenceTags;

    private final PaymentServiceRepository services;

    private final PaymentMethodRepository methods;

    private final TagService tags;

    private final OccurrenceTransactions transactions;

    private final PaymentAttachmentStore attachments;

    private final ReminderCancellations cancellations;

    private final FileService files;

    /** Adds a one-off payment with its tags; the method, when given, is locked before the row is written. */
    @Transactional
    public PaymentOccurrence createOneOff(PersonId owner, OccurrenceDraft draft, List<UUID> tagIds) {
        tags.requireOwned(owner, tagIds);
        requireChoosableMethod(owner, draft.methodId());
        OccurrenceFields fields = fieldsOf(draft, null);
        PaymentOccurrenceEntity created = occurrences.saveAndFlush(PaymentOccurrenceEntity.oneOff(owner, fields));
        occurrenceTags.saveAll(tagIds.stream()
                .distinct()
                .map(tagId -> new PaymentOccurrenceTagEntity(owner, created.getId(), tagId))
                .toList());
        return PaymentServiceMapper.toOccurrence(created);
    }

    /** Adds a payment outside the rhythm of a service; it shows the tags of the service. */
    @Transactional
    public PaymentOccurrence createAdditional(PersonId owner, UUID serviceId, OccurrenceDraft draft) {
        requireChoosableMethod(owner, draft.methodId());
        PaymentServiceEntity service = services.findLockedByIdAndPersonId(serviceId, owner.value())
                .orElseThrow(PaymentError.PAYMENT_SERVICE_NOT_FOUND::exception);
        OccurrenceFields fields = fieldsOf(draft, service.getCurrency());
        PaymentOccurrenceEntity created =
                occurrences.saveAndFlush(PaymentOccurrenceEntity.additional(owner, serviceId, fields));
        return PaymentServiceMapper.toOccurrence(created);
    }

    /**
     * Settles by hand: paid with an amount (zero is valid) and a currency, or skipped. The occurrence is read
     * under its lock, so a settlement that lost a race to the automatic one or to another request answers
     * 409 {@code OCCURRENCE_ALREADY_SETTLED} and changes nothing. A single-use card is retired in this same
     * transaction.
     */
    public PaymentOccurrence settle(PersonId owner, UUID id, SettleCommand command, Instant now) {
        return transactions.retrying(() -> settleOnce(owner, id, command, now));
    }

    private Optional<PaymentOccurrence> settleOnce(PersonId owner, UUID id, SettleCommand command, Instant now) {
        OccurrenceRoute route = routeOf(owner, id);
        boolean paying = command.target() == PaymentStatus.PAID_MANUAL;
        boolean explicit = paying && command.methodId() != null;
        UUID wanted = !paying ? null : explicit ? command.methodId() : route.suggestedMethodId();
        PaymentMethodEntity method = wanted == null ? null : lockMethod(owner, wanted, explicit);
        PaymentServiceEntity service = lockServiceOf(owner, route);
        boolean usesDefault = paying && !explicit && route.chosenMethodId() == null;
        if (usesDefault && service != null && !Objects.equals(service.getDefaultMethodId(), route.defaultMethodId())) {
            return Optional.empty();
        }
        PaymentOccurrenceEntity occurrence = lockOccurrence(owner, id);
        String serviceCurrency = service == null ? null : service.getCurrency();
        ManualPayment payment = paying
                ? new ManualPayment(command.amount(), command.currency(), occurrence.getCurrency(), serviceCurrency)
                : null;
        SettlePolicy.check(occurrence.getStatus(), command.target(), payment).ifPresent(violation -> {
            throw settleRejection(violation);
        });
        PaymentStatus before = occurrence.getStatus();
        if (!paying) {
            occurrence.skip(command.note());
            return Optional.of(closed(owner, occurrence, service, before));
        }
        ManualPayment paid = Objects.requireNonNull(payment);
        BigDecimal amount = PaymentAmounts.normalize(Objects.requireNonNull(paid.amount()));
        String currency = Objects.requireNonNull(paid.resolvedCurrency());
        Instant paidAt = command.paidAt() == null ? now : command.paidAt();
        UUID settledWith = method == null ? null : useForManualSettlement(method, explicit);
        occurrence.pay(amount, currency, paidAt, settledWith, command.note());
        return Optional.of(closed(owner, occurrence, service, before));
    }

    /**
     * Settles an {@code EXPECTED} occurrence of an {@code AUTO} service for velma. The state, the due date
     * and the settle mode are checked again under the locks. Returns {@code true} when the occurrence was
     * settled and {@code false} when someone else got there first or the row no longer qualifies. The payment
     * is recorded at the start of the due day in the zone of the person.
     */
    boolean autoSettle(PersonId owner, UUID id, LocalDate today, ZoneId zone) {
        return transactions.retrying(() -> autoSettleOnce(owner, id, today, zone));
    }

    private Optional<Boolean> autoSettleOnce(PersonId owner, UUID id, LocalDate today, ZoneId zone) {
        Optional<OccurrenceRoute> found = occurrences.routeOf(id, owner.value());
        if (found.isEmpty() || found.get().serviceId() == null) {
            return Optional.of(false);
        }
        OccurrenceRoute route = found.get();
        UUID wanted = route.suggestedMethodId();
        PaymentMethodEntity method = wanted == null ? null : lockMethod(owner, wanted, false);
        PaymentServiceEntity service = lockServiceOf(owner, route);
        if (service == null) {
            return Optional.of(false);
        }
        if (route.chosenMethodId() == null && !Objects.equals(service.getDefaultMethodId(), route.defaultMethodId())) {
            return Optional.empty();
        }
        Optional<PaymentOccurrenceEntity> locked = occurrences.findLockedByIdAndPersonId(id, owner.value());
        if (locked.isEmpty()) {
            return Optional.of(false);
        }
        PaymentOccurrenceEntity occurrence = locked.get();
        boolean auto = service.getSettleMode() == SettleMode.AUTO;
        if (!SettlePolicy.canAutoSettle(occurrence.getStatus(), occurrence.getDueDate(), auto, today)) {
            return Optional.of(false);
        }
        UUID settledWith = method == null ? null : useForAutoSettlement(method);
        Instant paidAt = Objects.requireNonNull(occurrence.getDueDate())
                .atStartOfDay(zone)
                .toInstant();
        PaymentStatus before = occurrence.getStatus();
        occurrence.autoSettle(paidAt, settledWith);
        closed(owner, occurrence, service, before);
        return Optional.of(true);
    }

    /** Sets the day of "remind me later" on an open occurrence and replaces its pending delivery. */
    @Transactional
    public void setReminder(PersonId owner, UUID id, LocalDate date) {
        PaymentOccurrenceEntity occurrence = lockOpen(owner, id);
        occurrence.remindOn(date);
        occurrences.flush();
        cancellations.snoozeOf(owner, id);
    }

    /** Clears "remind me later" and cancels its pending delivery; a settled occurrence has none left. */
    @Transactional
    public void clearReminder(PersonId owner, UUID id) {
        OccurrenceRoute route = routeOf(owner, id);
        lockServiceOf(owner, route);
        PaymentOccurrenceEntity occurrence = lockOccurrence(owner, id);
        occurrence.remindOn(null);
        occurrences.flush();
        cancellations.snoozeOf(owner, id);
    }

    private PaymentOccurrenceEntity lockOpen(PersonId owner, UUID id) {
        OccurrenceRoute route = routeOf(owner, id);
        lockServiceOf(owner, route);
        PaymentOccurrenceEntity occurrence = lockOccurrence(owner, id);
        if (occurrence.getStatus().isSettled()) {
            throw PaymentError.OCCURRENCE_ALREADY_SETTLED.exception();
        }
        return occurrence;
    }

    /**
     * Opens a paid or skipped occurrence again: {@code EXPECTED} with a due date, {@code AWAITING_INVOICE}
     * without; the known amount stays. A single-use card that this settlement retired comes back to the
     * choice; a card the person retired or deleted does not.
     */
    public PaymentOccurrence reopen(PersonId owner, UUID id) {
        return transactions.retrying(() -> reopenOnce(owner, id));
    }

    private Optional<PaymentOccurrence> reopenOnce(PersonId owner, UUID id) {
        OccurrenceRoute route = routeOf(owner, id);
        UUID settledWith = route.settledMethodId();
        PaymentMethodEntity method = settledWith == null ? null : lockMethod(owner, settledWith, false);
        lockServiceOf(owner, route);
        PaymentOccurrenceEntity occurrence = lockOccurrence(owner, id);
        if (!Objects.equals(occurrence.getSettledMethodId(), settledWith)) {
            return Optional.empty();
        }
        if (!occurrence.getStatus().isSettled()) {
            throw PaymentError.OCCURRENCE_NOT_SETTLED.exception();
        }
        if (method != null) {
            method.restoreIfSpent();
        }
        occurrence.reopen();
        return Optional.of(saved(occurrence));
    }

    /**
     * Corrects the amount, currency, due date and note. The period of a scheduled occurrence never moves,
     * so the rhythm of the service is untouched. A paid occurrence keeps an amount; a closed one keeps its
     * state, an open one follows its due date.
     */
    @Transactional
    public PaymentOccurrence correct(PersonId owner, UUID id, OccurrenceCorrection correction) {
        OccurrenceRoute route = routeOf(owner, id);
        PaymentServiceEntity service = lockServiceOf(owner, route);
        PaymentOccurrenceEntity occurrence = lockOccurrence(owner, id);
        BigDecimal amount = correction.amount() == null ? null : PaymentAmounts.normalize(correction.amount());
        if (amount == null && occurrence.getStatus() == PaymentStatus.PAID_MANUAL) {
            throw ApiException.atField(PaymentError.OCCURRENCE_AMOUNT_REQUIRED, AMOUNT_POINTER);
        }
        String currency = correction.currency() != null ? correction.currency() : occurrence.getCurrency();
        if (currency == null && amount != null && service != null) {
            currency = service.getCurrency();
        }
        if (amount != null && currency == null) {
            throw ApiException.atField(PaymentError.OCCURRENCE_CURRENCY_REQUIRED, CURRENCY_POINTER);
        }
        PaymentStatus before = occurrence.getStatus();
        boolean changed = !Objects.equals(occurrence.getDueDate(), correction.dueDate())
                || !Objects.equals(occurrence.getAmount(), amount)
                || !Objects.equals(occurrence.getCurrency(), currency);
        occurrence.correct(amount, currency, correction.dueDate(), correction.note());
        PaymentOccurrence result = saved(occurrence);
        if (changed && !occurrence.getStatus().isSettled()) {
            cancellations.dueSoonOf(owner, occurrence);
            cancellations.snoozeOf(owner, id);
            if (before == PaymentStatus.AWAITING_INVOICE && service != null) {
                cancellations.missingInvoiceMonthOf(owner, occurrence, service);
            }
        }
        return result;
    }

    /** Deletes a one-off payment with its tag assignments; every other occurrence answers 409. */
    @Transactional
    public void delete(PersonId owner, UUID id) {
        PaymentOccurrenceEntity occurrence = lockOccurrence(owner, id);
        if (occurrence.getOrigin() != OccurrenceOrigin.ONE_OFF) {
            throw PaymentError.OCCURRENCE_NOT_ONE_OFF.exception();
        }
        cancellations.dueSoonOf(owner, occurrence);
        cancellations.snoozeOf(owner, id);
        files.detachAll(owner, attachments.fileIdsOfOccurrence(id));
        occurrences.delete(occurrence);
        occurrences.flush();
    }

    private OccurrenceRoute routeOf(PersonId owner, UUID id) {
        return occurrences.routeOf(id, owner.value()).orElseThrow(PaymentError.OCCURRENCE_NOT_FOUND::exception);
    }

    private PaymentOccurrenceEntity lockOccurrence(PersonId owner, UUID id) {
        return occurrences
                .findLockedByIdAndPersonId(id, owner.value())
                .orElseThrow(PaymentError.OCCURRENCE_NOT_FOUND::exception);
    }

    private @Nullable PaymentServiceEntity lockServiceOf(PersonId owner, OccurrenceRoute route) {
        UUID serviceId = route.serviceId();
        if (serviceId == null) {
            return null;
        }
        return services.findLockedByIdAndPersonId(serviceId, owner.value())
                .orElseThrow(PaymentError.OCCURRENCE_NOT_FOUND::exception);
    }

    /**
     * Locks the method before any service or occurrence. A method the person asked for that is missing is
     * not found; one that is only implied (chosen or default) and gone cannot be, because the foreign keys
     * restrict its removal.
     */
    private @Nullable PaymentMethodEntity lockMethod(PersonId owner, UUID methodId, boolean explicit) {
        Optional<PaymentMethodEntity> found = methods.findLockedByIdAndPersonId(methodId, owner.value());
        if (found.isEmpty() && explicit) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_NOT_FOUND, METHOD_POINTER);
        }
        return found.orElse(null);
    }

    /** The method chosen while adding a payment must exist, be the person's and not be retired. */
    private void requireChoosableMethod(PersonId owner, @Nullable UUID methodId) {
        if (methodId == null) {
            return;
        }
        PaymentMethodEntity method = lockMethod(owner, methodId, true);
        if (method != null && method.isRetired()) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_RETIRED, METHOD_POINTER);
        }
    }

    /**
     * Applies the rules of a method a person settles with. A card another payment already used up is
     * rejected, also when it was only suggested; a retired method the person asked for is rejected; a
     * suggested method retired by the person stays valid as history. A single-use card leaves every choice
     * in this transaction.
     */
    private UUID useForManualSettlement(PaymentMethodEntity method, boolean explicit) {
        if (method.isRetiredByUse()) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_SINGLE_USE_SPENT, METHOD_POINTER);
        }
        if (explicit && method.isRetired()) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_RETIRED, METHOD_POINTER);
        }
        spendIfSingleUse(method);
        return method.getId();
    }

    /**
     * The automatic settlement never fails on a method: a card another payment used up leaves the settlement
     * without a method, and a method retired by the person is still valid history.
     */
    private @Nullable UUID useForAutoSettlement(PaymentMethodEntity method) {
        if (method.isRetiredByUse()) {
            return null;
        }
        spendIfSingleUse(method);
        return method.getId();
    }

    private void spendIfSingleUse(PaymentMethodEntity method) {
        if (method.isSingleUse() && !method.isRetired()) {
            method.spend();
            cancellations.card(new PersonId(method.getPersonId()), method.getId());
        }
    }

    private OccurrenceFields fieldsOf(OccurrenceDraft draft, @Nullable String serviceCurrency) {
        String currency = draft.currency() != null ? draft.currency() : serviceCurrency;
        BigDecimal amount = draft.amount() == null ? null : PaymentAmounts.normalize(draft.amount());
        if (amount != null && currency == null) {
            throw ApiException.atField(PaymentError.OCCURRENCE_CURRENCY_REQUIRED, CURRENCY_POINTER);
        }
        return new OccurrenceFields(draft.title(), amount, currency, draft.dueDate(), draft.methodId(), draft.note());
    }

    /** Flushes a settled occurrence and cancels the reminders its new state made pointless. */
    private PaymentOccurrence closed(
            PersonId owner,
            PaymentOccurrenceEntity occurrence,
            @Nullable PaymentServiceEntity service,
            PaymentStatus before) {
        PaymentOccurrence result = saved(occurrence);
        if (service == null) {
            cancellations.dueSoonOf(owner, occurrence);
            cancellations.snoozeOf(owner, occurrence.getId());
        } else {
            cancellations.occurrenceClosed(owner, occurrence, service, before);
        }
        return result;
    }

    private PaymentOccurrence saved(PaymentOccurrenceEntity occurrence) {
        occurrences.flush();
        return PaymentServiceMapper.toOccurrence(occurrence);
    }

    private static ApiException settleRejection(SettleViolation violation) {
        return switch (violation) {
            case TARGET_NOT_ALLOWED -> ApiException.atField(PaymentError.OCCURRENCE_TARGET_NOT_ALLOWED, STATUS_POINTER);
            case AMOUNT_REQUIRED -> ApiException.atField(PaymentError.OCCURRENCE_AMOUNT_REQUIRED, AMOUNT_POINTER);
            case AMOUNT_INVALID -> ApiException.atField(PaymentError.OCCURRENCE_AMOUNT_INVALID, AMOUNT_POINTER);
            case CURRENCY_REQUIRED -> ApiException.atField(PaymentError.OCCURRENCE_CURRENCY_REQUIRED, CURRENCY_POINTER);
            case ALREADY_SETTLED -> PaymentError.OCCURRENCE_ALREADY_SETTLED.exception();
        };
    }
}
