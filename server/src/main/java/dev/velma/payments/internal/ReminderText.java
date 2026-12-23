package dev.velma.payments.internal;

import dev.velma.notifications.NotificationLimits;
import dev.velma.payments.domain.ReminderKind;
import java.math.BigDecimal;
import java.util.Locale;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/**
 * What a payment reminder says: its kind, the title, the amount (empty when unknown), a date and the
 * relative address it opens. The texts live in the message bundles under
 * {@code notifications.payments.reminder.<kind>.title} and {@code .message}; the amount reads "unknown" in
 * the language of the person when it is empty.
 *
 * @param kind the kind of the reminder
 * @param title the title of the payment, service or card
 * @param amount the amount, or {@code null} when unknown
 * @param currency the currency of the amount
 * @param date the due, end, expiry or month date shown in the text
 * @param url the frontend address of the occurrence, service or method list
 */
record ReminderText(
        ReminderKind kind,
        String title,
        @Nullable BigDecimal amount,
        @Nullable String currency,
        @Nullable Object date,
        String url) {

    private static final String KEY_PREFIX = "payments.reminder.";

    /** The message key, for example {@code payments.reminder.due_soon}. */
    String messageKey() {
        return KEY_PREFIX + kind.name().toLowerCase(Locale.ROOT);
    }

    /** The parameters of the message; a missing amount is the empty string. */
    Map<String, String> parameters() {
        String amountText = amount == null ? "" : amount.toPlainString() + (currency == null ? "" : " " + currency);
        String dateText = date == null ? "" : date.toString();

        return Map.of("title", cap(title), "amount", cap(amountText), "date", dateText);
    }

    private static String cap(String value) {
        int max = NotificationLimits.PARAMETER_VALUE_MAX_LENGTH;
        return value.length() <= max ? value : value.substring(0, max);
    }
}
