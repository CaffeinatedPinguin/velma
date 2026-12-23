package dev.velma.payments.internal;

import dev.velma.payments.PaymentSettings;
import dev.velma.payments.domain.ReminderSetting;
import dev.velma.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One person's payment reminder settings; the row exists only after the first write. */
@Getter
@Entity
@Table(name = "payment_settings")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PaymentSettingsEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "due_soon_enabled", nullable = false)
    private boolean dueSoonEnabled;

    @Column(name = "due_soon_days", nullable = false)
    private int dueSoonDays;

    @Column(name = "missing_invoice_enabled", nullable = false)
    private boolean missingInvoiceEnabled;

    @Column(name = "missing_invoice_days", nullable = false)
    private int missingInvoiceDays;

    @Column(name = "service_end_enabled", nullable = false)
    private boolean serviceEndEnabled;

    @Column(name = "service_end_days", nullable = false)
    private int serviceEndDays;

    @Column(name = "card_expiry_enabled", nullable = false)
    private boolean cardExpiryEnabled;

    @Column(name = "card_expiry_days", nullable = false)
    private int cardExpiryDays;

    PaymentSettingsEntity(UUID personId, PaymentSettings settings) {
        super(UUID.randomUUID());
        this.personId = personId;
        apply(settings);
    }

    /** Replaces all four rules at once, so one request never leaves a mix of two writes. */
    void apply(PaymentSettings settings) {
        this.dueSoonEnabled = settings.dueSoon().enabled();
        this.dueSoonDays = settings.dueSoon().days();
        this.missingInvoiceEnabled = settings.missingInvoice().enabled();
        this.missingInvoiceDays = settings.missingInvoice().days();
        this.serviceEndEnabled = settings.serviceEnd().enabled();
        this.serviceEndDays = settings.serviceEnd().days();
        this.cardExpiryEnabled = settings.cardExpiry().enabled();
        this.cardExpiryDays = settings.cardExpiry().days();
    }

    PaymentSettings toSettings() {
        return new PaymentSettings(
                new ReminderSetting(dueSoonEnabled, dueSoonDays),
                new ReminderSetting(missingInvoiceEnabled, missingInvoiceDays),
                new ReminderSetting(serviceEndEnabled, serviceEndDays),
                new ReminderSetting(cardExpiryEnabled, cardExpiryDays));
    }
}
