package dev.velma.payments.internal;

import dev.velma.notifications.NotificationLimits;
import dev.velma.payments.domain.ReminderKind;
import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The message keys, parameters and relative addresses of the payment reminders. The texts live in the
 * message bundles under {@code notifications.<key>.title} and {@code .message}; the parameters are
 * {@code title}, {@code amount} (empty when unknown, shown as "unknown" in the language of the person)
 * and {@code date}. The addresses are the frontend routes.
 */
final class ReminderMessages {

    private static final String KEY_PREFIX = "payments.reminder.";

    private static final String OCCURRENCE_URL = "/payments/occurrences/";

    private static final String SERVICE_URL = "/payments/services/";

    static final String METHODS_URL = "/payments/methods";

    private ReminderMessages() {}

    /** The message key of a kind, for example {@code payments.reminder.due_soon}. */
    static String keyOf(ReminderKind kind) {
        return KEY_PREFIX + kind.name().toLowerCase(java.util.Locale.ROOT);
    }

    static String occurrenceUrl(UUID occurrenceId) {
        return OCCURRENCE_URL + occurrenceId;
    }

    static String serviceUrl(UUID serviceId) {
        return SERVICE_URL + serviceId;
    }

    /** The parameters of a reminder; a missing amount is the empty string. */
    static Map<String, String> parameters(
            String title, @Nullable BigDecimal amount, @Nullable String currency, @Nullable Object date) {
        String amountText = amount == null ? "" : amount.toPlainString() + (currency == null ? "" : " " + currency);
        return Map.of(
                "title", cap(title),
                "amount", cap(amountText),
                "date", date == null ? "" : date.toString());
    }

    private static String cap(String value) {
        int max = NotificationLimits.PARAMETER_VALUE_MAX_LENGTH;
        return value.length() <= max ? value : value.substring(0, max);
    }
}
