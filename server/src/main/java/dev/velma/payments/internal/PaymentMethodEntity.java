package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentLimits;
import dev.velma.payments.PaymentMethodDraft;
import dev.velma.payments.PaymentMethodType;
import dev.velma.payments.domain.ReminderMode;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.YearMonth;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.jspecify.annotations.Nullable;

/** One payment method row; the person id is a scalar without a foreign key. */
@Getter
@Entity
@Table(name = "payment_method")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PaymentMethodEntity extends BaseEntity {

    private static final int ENUM_COLUMN_LENGTH = 20;

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false, length = ENUM_COLUMN_LENGTH)
    private PaymentMethodType type;

    @Column(name = "name", nullable = false, length = PaymentLimits.NAME_MAX_LENGTH)
    private String name;

    @Column(name = "retired", nullable = false)
    private boolean retired;

    @Column(name = "retired_by_use", nullable = false)
    private boolean retiredByUse;

    @Column(name = "single_use", nullable = false)
    private boolean singleUse;

    @Column(name = "last_four", length = PaymentLimits.LAST_FOUR_LENGTH)
    private @Nullable String lastFour;

    @Column(name = "expiry_year")
    private @Nullable Integer expiryYear;

    @Column(name = "expiry_month")
    private @Nullable Integer expiryMonth;

    @Column(name = "bank_name", length = PaymentLimits.BANK_NAME_MAX_LENGTH)
    private @Nullable String bankName;

    @Column(name = "paypal_email", length = PaymentLimits.PAYPAL_EMAIL_MAX_LENGTH)
    private @Nullable String paypalEmail;

    @Enumerated(EnumType.STRING)
    @Column(name = "expiry_reminder_mode", length = ENUM_COLUMN_LENGTH)
    private @Nullable ReminderMode expiryReminderMode;

    @Column(name = "expiry_reminder_days")
    private @Nullable Integer expiryReminderDays;

    PaymentMethodEntity(PersonId owner, PaymentMethodDraft draft) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.type = draft.type();
        this.name = draft.name();
        apply(draft);
    }

    /**
     * Takes the method out of every choice on the person's own decision; the services and the history
     * that use it keep it. A card retired this way never comes back by reopening a payment.
     */
    void retire() {
        this.retired = true;
        this.retiredByUse = false;
    }

    /** Retires a single-use card because a settlement used it; reopening that payment may bring it back. */
    void spend() {
        this.retired = true;
        this.retiredByUse = true;
    }

    /** Brings back a single-use card that a settlement retired; a card the person retired stays retired. */
    void restoreIfSpent() {
        if (retiredByUse) {
            this.retired = false;
            this.retiredByUse = false;
        }
    }

    /** Stores every field of the draft; fields that do not suit the kind are empty by then. */
    void apply(PaymentMethodDraft draft) {
        YearMonth expiry = draft.expiry();
        this.type = draft.type();
        this.name = draft.name();
        this.singleUse = draft.singleUse();
        this.lastFour = draft.lastFour();
        this.expiryYear = expiry == null ? null : expiry.getYear();
        this.expiryMonth = expiry == null ? null : expiry.getMonthValue();
        this.bankName = draft.bankName();
        this.paypalEmail = draft.paypalEmail();
        applyReminder(draft);
    }

    private void applyReminder(PaymentMethodDraft draft) {
        if (draft.type() != PaymentMethodType.CARD) {
            this.expiryReminderMode = null;
            this.expiryReminderDays = null;

            return;
        }

        ReminderOverride reminder = draft.expiryReminder();
        ReminderOverride effective = reminder == null ? ReminderOverride.INHERIT : reminder;
        this.expiryReminderMode = effective.mode();
        this.expiryReminderDays = effective.days();
    }
}
