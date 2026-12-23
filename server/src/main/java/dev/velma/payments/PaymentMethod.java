package dev.velma.payments;

import dev.velma.payments.domain.ReminderOverride;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * One payment method of a person. Only the last four digits and the month of expiry of a card are
 * kept, never a full number. A retired method is out of every choice but stays in the history.
 *
 * @param expiryReminder the card's choice for the expiry reminder; {@code null} for other kinds
 * @param defaultServiceCount in how many services the method is the default
 * @param identityLocked whether the method is in a settlement, so its type, last four digits, expiry and
 *     single-use flag cannot change (409 {@code PAYMENT_METHOD_IN_USE}); the name stays editable
 * @param usedAt the moment a retired single-use card was used, or {@code null}
 */
public record PaymentMethod(
        UUID id,
        PaymentMethodType type,
        String name,
        boolean retired,
        boolean singleUse,
        @Nullable String lastFour,
        @Nullable YearMonth expiry,
        @Nullable String bankName,
        @Nullable String paypalEmail,
        @Nullable ReminderOverride expiryReminder,
        int defaultServiceCount,
        boolean identityLocked,
        @Nullable Instant usedAt) {

    /**
     * The last day the card is valid, the end of its expiry month, or {@code null} without an expiry. The
     * caller counts the days left against the person's own business date.
     */
    public @Nullable LocalDate expiresOn() {
        return expiry == null ? null : expiry.atEndOfMonth();
    }
}
