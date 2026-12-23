package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.OccurrenceOrigin;
import dev.velma.payments.PaymentLimits;
import dev.velma.payments.domain.OccurrenceClassifier;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.jspecify.annotations.Nullable;

/**
 * One occurrence row: a period of a service, an additional payment of a service or a one-off payment.
 * The row is complete for settling, reopening and correcting; the materializer only creates the
 * scheduled ones. Every change of a scheduled or additional occurrence follows the lock of its service
 * row (ADR 0003); a one-off has no service and locks only its own row.
 */
@Getter
@Entity
@Table(name = "payment_occurrence")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PaymentOccurrenceEntity extends BaseEntity {

    private static final int ENUM_COLUMN_LENGTH = 20;

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "service_id")
    private @Nullable UUID serviceId;

    @Enumerated(EnumType.STRING)
    @Column(name = "origin", nullable = false, length = ENUM_COLUMN_LENGTH)
    private OccurrenceOrigin origin;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = ENUM_COLUMN_LENGTH)
    private PaymentStatus status;

    @Column(name = "title", length = PaymentLimits.TITLE_MAX_LENGTH)
    private @Nullable String title;

    @Column(name = "amount", precision = 12, scale = 2)
    private @Nullable BigDecimal amount;

    @Column(name = "currency", length = PaymentLimits.CURRENCY_LENGTH)
    private @Nullable String currency;

    @Column(name = "expected_date")
    private @Nullable LocalDate expectedDate;

    @Column(name = "due_date")
    private @Nullable LocalDate dueDate;

    @Column(name = "paid_at")
    private @Nullable Instant paidAt;

    @Column(name = "chosen_method_id")
    private @Nullable UUID chosenMethodId;

    @Column(name = "settled_method_id")
    private @Nullable UUID settledMethodId;

    @Column(name = "note", length = PaymentLimits.NOTE_MAX_LENGTH)
    private @Nullable String note;

    @Column(name = "reminder_at")
    private @Nullable LocalDate reminderAt;

    private PaymentOccurrenceEntity(
            PersonId owner,
            UUID serviceId,
            PaymentStatus status,
            @Nullable BigDecimal amount,
            @Nullable String currency,
            LocalDate period,
            @Nullable LocalDate dueDate) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.serviceId = serviceId;
        this.origin = OccurrenceOrigin.SCHEDULE;
        this.status = status;
        this.amount = amount;
        this.currency = currency;
        this.expectedDate = period;
        this.dueDate = dueDate;
    }

    /**
     * The occurrence of one period of a service. The variant decides the shape: a fixed day starts as
     * {@code EXPECTED} with the due date and the default amount, an occurrence until the invoice starts as
     * {@code AWAITING_INVOICE} with neither.
     */
    static PaymentOccurrenceEntity scheduled(PersonId owner, PaymentServiceEntity service, LocalDate period) {
        var variant = service.getVariant();
        boolean fixed = variant.hasDueDate();
        return new PaymentOccurrenceEntity(
                owner,
                service.getId(),
                variant.initialStatus(),
                fixed ? service.getDefaultAmount() : null,
                fixed ? service.getCurrency() : null,
                period,
                variant.dueDate(period));
    }

    /** A one-off payment: no service, its own title; it starts open by its due date. */
    static PaymentOccurrenceEntity oneOff(PersonId owner, OccurrenceFields fields) {
        return new PaymentOccurrenceEntity(owner, null, OccurrenceOrigin.ONE_OFF, fields);
    }

    /** An additional payment of a service: outside the rhythm, so it has no period of its own. */
    static PaymentOccurrenceEntity additional(PersonId owner, UUID serviceId, OccurrenceFields fields) {
        return new PaymentOccurrenceEntity(owner, serviceId, OccurrenceOrigin.ADDITIONAL, fields);
    }

    private PaymentOccurrenceEntity(
            PersonId owner, @Nullable UUID serviceId, OccurrenceOrigin origin, OccurrenceFields fields) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.serviceId = serviceId;
        this.origin = origin;
        this.status = OccurrenceClassifier.stateAfterReopen(fields.dueDate());
        this.title = fields.title();
        this.amount = fields.amount();
        this.currency = fields.currency();
        this.dueDate = fields.dueDate();
        this.chosenMethodId = fields.chosenMethodId();
        this.note = fields.note();
    }

    /** Pays the occurrence by hand. */
    void pay(BigDecimal paidAmount, String paidCurrency, Instant moment, @Nullable UUID method, @Nullable String text) {
        this.status = PaymentStatus.PAID_MANUAL;
        this.reminderAt = null;
        this.amount = paidAmount;
        this.currency = paidCurrency;
        this.paidAt = moment;
        this.settledMethodId = method;
        if (text != null) {
            this.note = text;
        }
    }

    /** Skips the occurrence; the known amount stays and nothing was paid. */
    void skip(@Nullable String text) {
        this.status = PaymentStatus.SKIPPED;
        this.reminderAt = null;
        if (text != null) {
            this.note = text;
        }
    }

    /** Settles the occurrence for velma; the amount stays as it was, also when unknown. */
    void autoSettle(Instant moment, @Nullable UUID method) {
        this.status = PaymentStatus.AUTO_SETTLED;
        this.reminderAt = null;
        this.paidAt = moment;
        this.settledMethodId = method;
    }

    /** Opens a closed occurrence again; the known amount stays, the moment and the method of payment go. */
    void reopen() {
        this.status = OccurrenceClassifier.stateAfterReopen(dueDate);
        this.paidAt = null;
        this.settledMethodId = null;
    }

    /**
     * Corrects the amount, currency, due date and note. The period never moves. An open occurrence follows
     * its due date (with it {@code EXPECTED}, without it {@code AWAITING_INVOICE}); a closed one keeps its state.
     */
    void correct(
            @Nullable BigDecimal newAmount,
            @Nullable String newCurrency,
            @Nullable LocalDate newDue,
            @Nullable String text) {
        this.amount = newAmount;
        this.currency = newCurrency;
        this.dueDate = newDue;
        this.note = text;
        this.status = OccurrenceClassifier.stateAfterDueDateCorrection(status, newDue);
    }

    /** Sets or clears the day of "remind me later". */
    void remindOn(@Nullable LocalDate date) {
        this.reminderAt = date;
    }
}
