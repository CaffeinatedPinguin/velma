package dev.velma.payments;

/**
 * The payment reminder settings of one person: one rule per {@link ReminderKind}. Every rule starts
 * switched off with the initial number of days of its kind.
 */
public record PaymentSettings(
        ReminderRule dueSoon, ReminderRule missingInvoice, ReminderRule serviceEnd, ReminderRule cardExpiry) {

    /** What a person without stored settings has: everything off, initial days. */
    public static PaymentSettings defaults() {
        return new PaymentSettings(
                off(ReminderKind.DUE_SOON),
                off(ReminderKind.MISSING_INVOICE),
                off(ReminderKind.SERVICE_END),
                off(ReminderKind.CARD_EXPIRY));
    }

    private static ReminderRule off(ReminderKind kind) {
        return new ReminderRule(false, kind.defaultDays());
    }
}
