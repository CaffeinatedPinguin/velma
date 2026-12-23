package dev.velma.payments;

import dev.velma.payments.domain.ReminderOverride;
import java.time.YearMonth;
import org.jspecify.annotations.Nullable;

/**
 * The input of a payment method create or update. The constructor is the single place a name becomes
 * its stored form; the service checks the length of that value and which fields suit the kind.
 *
 * @param expiryReminder the card's own choice for the expiry reminder; {@code null} means none given
 */
public record PaymentMethodDraft(
        PaymentMethodType type,
        String name,
        boolean singleUse,
        @Nullable String lastFour,
        @Nullable YearMonth expiry,
        @Nullable String bankName,
        @Nullable String paypalEmail,
        @Nullable ReminderOverride expiryReminder) {

    public PaymentMethodDraft {
        name = name.strip();
        bankName = bankName == null || bankName.isBlank() ? null : bankName.strip();
    }
}
