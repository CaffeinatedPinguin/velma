package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.OccurrenceOrigin;
import dev.velma.payments.PaymentLimits;
import dev.velma.payments.domain.OccurrenceStatus;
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
    private OccurrenceStatus status;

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

    private PaymentOccurrenceEntity(
            PersonId owner,
            UUID serviceId,
            OccurrenceStatus status,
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
}
