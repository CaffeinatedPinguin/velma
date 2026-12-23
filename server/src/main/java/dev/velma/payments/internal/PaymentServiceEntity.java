package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentLimits;
import dev.velma.payments.PaymentServiceDraft;
import dev.velma.payments.ProviderDetails;
import dev.velma.payments.ServiceReminders;
import dev.velma.payments.ServiceType;
import dev.velma.payments.SettleMode;
import dev.velma.payments.domain.ReminderMode;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.payments.domain.ScheduleUnit;
import dev.velma.payments.domain.ScheduleVariant;
import dev.velma.payments.domain.ServiceStatePolicy;
import dev.velma.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.jspecify.annotations.Nullable;

/**
 * One service row. The person id is a scalar; the rhythm is the anchor, the unit, the interval and
 * the variant, replaced as a whole by a schedule change. Every write goes through a read that took the
 * row lock ({@link PaymentServiceRepository#findLockedByIdAndPersonId}).
 */
@Getter
@Entity
@Table(name = "payment_service")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PaymentServiceEntity extends BaseEntity {

    private static final int ENUM_COLUMN_LENGTH = 20;

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false, length = ENUM_COLUMN_LENGTH)
    private ServiceType type;

    @Column(name = "title", nullable = false, length = PaymentLimits.TITLE_MAX_LENGTH)
    private String title;

    @Column(name = "description", length = PaymentLimits.DESCRIPTION_MAX_LENGTH)
    private @Nullable String description;

    @Column(name = "default_method_id")
    private @Nullable UUID defaultMethodId;

    @Column(
            name = "default_amount",
            precision = PaymentLimits.AMOUNT_PRECISION,
            scale = PaymentLimits.AMOUNT_FRACTION_DIGITS)
    private @Nullable BigDecimal defaultAmount;

    @Column(name = "currency", length = PaymentLimits.CURRENCY_LENGTH)
    private @Nullable String currency;

    @Enumerated(EnumType.STRING)
    @Column(name = "settle_mode", nullable = false, length = ENUM_COLUMN_LENGTH)
    private SettleMode settleMode;

    @Column(name = "auto_renew", nullable = false)
    private boolean autoRenew;

    @Column(name = "anchor_date", nullable = false)
    private LocalDate anchorDate;

    @Column(name = "effective_from", nullable = false)
    private LocalDate effectiveFrom;

    @Column(name = "started_on", nullable = false)
    private LocalDate startedOn;

    @Enumerated(EnumType.STRING)
    @Column(name = "schedule_unit", nullable = false, length = ENUM_COLUMN_LENGTH)
    private ScheduleUnit scheduleUnit;

    @Column(name = "interval_count", nullable = false)
    private int intervalCount;

    @Enumerated(EnumType.STRING)
    @Column(name = "variant", nullable = false, length = ENUM_COLUMN_LENGTH)
    private ScheduleVariant variant;

    @Column(name = "end_date")
    private @Nullable LocalDate endDate;

    @Column(name = "renewed_from_id")
    private @Nullable UUID renewedFromId;

    @Column(name = "provider_url", length = PaymentLimits.PROVIDER_URL_MAX_LENGTH)
    private @Nullable String providerUrl;

    @Column(name = "provider_login", length = PaymentLimits.PROVIDER_LOGIN_MAX_LENGTH)
    private @Nullable String providerLogin;

    @Column(name = "customer_number", length = PaymentLimits.CUSTOMER_NUMBER_MAX_LENGTH)
    private @Nullable String customerNumber;

    @Column(name = "provider_phone", length = PaymentLimits.PROVIDER_PHONE_MAX_LENGTH)
    private @Nullable String providerPhone;

    @Column(name = "recipient", length = PaymentLimits.RECIPIENT_MAX_LENGTH)
    private @Nullable String recipient;

    @Column(name = "account_number", length = PaymentLimits.ACCOUNT_NUMBER_MAX_LENGTH)
    private @Nullable String accountNumber;

    @Column(name = "transfer_title", length = PaymentLimits.TRANSFER_TITLE_MAX_LENGTH)
    private @Nullable String transferTitle;

    @Enumerated(EnumType.STRING)
    @Column(name = "due_soon_mode", nullable = false, length = ENUM_COLUMN_LENGTH)
    private ReminderMode dueSoonMode;

    @Column(name = "due_soon_days")
    private @Nullable Integer dueSoonDays;

    @Enumerated(EnumType.STRING)
    @Column(name = "missing_invoice_mode", nullable = false, length = ENUM_COLUMN_LENGTH)
    private ReminderMode missingInvoiceMode;

    @Column(name = "missing_invoice_days")
    private @Nullable Integer missingInvoiceDays;

    @Enumerated(EnumType.STRING)
    @Column(name = "service_end_mode", nullable = false, length = ENUM_COLUMN_LENGTH)
    private ReminderMode serviceEndMode;

    @Column(name = "service_end_days")
    private @Nullable Integer serviceEndDays;

    PaymentServiceEntity(PersonId owner, PaymentServiceDraft draft, ScheduleRule rule, @Nullable UUID renewedFromId) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.renewedFromId = renewedFromId;
        this.type = draft.type();
        this.title = draft.title();
        this.settleMode = draft.settleMode();
        this.anchorDate = rule.anchor();
        this.effectiveFrom = rule.effectiveFrom();
        this.startedOn = rule.effectiveFrom();
        this.scheduleUnit = rule.unit();
        this.intervalCount = rule.interval();
        this.variant = rule.variant();
        this.dueSoonMode = draft.reminders().dueSoon().mode();
        this.missingInvoiceMode = draft.reminders().missingInvoice().mode();
        this.serviceEndMode = draft.reminders().serviceEnd().mode();
        apply(draft);
    }

    /** Stores every field of the draft; the rhythm and the renewal link stay as they are. */
    void apply(PaymentServiceDraft draft) {
        this.type = draft.type();
        this.title = draft.title();
        this.description = draft.description();
        this.defaultMethodId = draft.defaultMethodId();
        this.defaultAmount = draft.defaultAmount();
        this.currency = draft.currency();
        this.settleMode = draft.settleMode();
        this.autoRenew = draft.autoRenew();
        this.endDate = draft.endDate();
        applyProvider(draft.provider());
        applyReminders(draft.reminders());
    }

    /** Replaces the whole rhythm; the start of the service itself stays. */
    void applyRule(ScheduleRule rule) {
        this.anchorDate = rule.anchor();
        this.effectiveFrom = rule.effectiveFrom();
        this.scheduleUnit = rule.unit();
        this.intervalCount = rule.interval();
        this.variant = rule.variant();
    }

    /** The end of a renewed service is the anchor of the renewal; its period is generated by the renewal. */
    void endAt(LocalDate date) {
        this.endDate = date;
    }

    ScheduleRule rule() {
        return new ScheduleRule(anchorDate, scheduleUnit, intervalCount, effectiveFrom, variant);
    }

    ProviderDetails provider() {
        return new ProviderDetails(
                providerUrl, providerLogin, customerNumber, providerPhone, recipient, accountNumber, transferTitle);
    }

    ServiceReminders reminders() {
        return new ServiceReminders(
                new ReminderOverride(dueSoonMode, dueSoonDays),
                new ReminderOverride(missingInvoiceMode, missingInvoiceDays),
                new ReminderOverride(serviceEndMode, serviceEndDays));
    }

    /** The last day periods are generated for ({@link ServiceStatePolicy#generationEnd}). */
    @Nullable
    LocalDate generationEnd(boolean renewed) {
        return ServiceStatePolicy.generationEnd(endDate, renewed);
    }

    private void applyProvider(ProviderDetails provider) {
        this.providerUrl = provider.url();
        this.providerLogin = provider.login();
        this.customerNumber = provider.customerNumber();
        this.providerPhone = provider.phone();
        this.recipient = provider.recipient();
        this.accountNumber = provider.accountNumber();
        this.transferTitle = provider.transferTitle();
    }

    private void applyReminders(ServiceReminders reminders) {
        this.dueSoonMode = reminders.dueSoon().mode();
        this.dueSoonDays = reminders.dueSoon().days();
        this.missingInvoiceMode = reminders.missingInvoice().mode();
        this.missingInvoiceDays = reminders.missingInvoice().days();
        this.serviceEndMode = reminders.serviceEnd().mode();
        this.serviceEndDays = reminders.serviceEnd().days();
    }
}
