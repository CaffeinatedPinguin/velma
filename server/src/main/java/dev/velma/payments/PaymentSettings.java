package dev.velma.payments;

import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ReminderSetting;

/**
 * The payment reminder settings of one person: one setting per {@link ReminderKind}. Every rule starts
 * switched off with the initial number of days of its kind.
 */
public record PaymentSettings(
        ReminderSetting dueSoon,
        ReminderSetting missingInvoice,
        ReminderSetting serviceEnd,
        ReminderSetting cardExpiry) {

    private static final int DUE_SOON_INITIAL_DAYS = 3;

    private static final int MISSING_INVOICE_INITIAL_DAYS = 7;

    private static final int SERVICE_END_INITIAL_DAYS = 14;

    private static final int CARD_EXPIRY_INITIAL_DAYS = 14;

    /** What a person without stored settings has: everything off, initial days. */
    public static PaymentSettings defaults() {
        return new PaymentSettings(
                off(DUE_SOON_INITIAL_DAYS),
                off(MISSING_INVOICE_INITIAL_DAYS),
                off(SERVICE_END_INITIAL_DAYS),
                off(CARD_EXPIRY_INITIAL_DAYS));
    }

    private static ReminderSetting off(int initialDays) {
        return new ReminderSetting(false, initialDays);
    }
}
