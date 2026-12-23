package dev.velma.payments.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Money rules shared by the payments model. Amounts are {@code DECIMAL(12,2)}: not negative, at most
 * two decimal places, at most ten integer digits. Zero is a valid amount; an unknown amount is null,
 * never zero. Derived values (averages) are rounded half up to two places, once, at the end.
 */
public final class PaymentAmounts {

    /** Decimal places of a stored amount. */
    public static final int SCALE = 2;

    /** How a derived amount is rounded to {@link #SCALE} places. */
    public static final RoundingMode ROUNDING = RoundingMode.HALF_UP;

    private static final int MAX_INTEGER_DIGITS = 10;

    private static final int CURRENCY_LENGTH = 3;

    private PaymentAmounts() {}

    /** Whether the amount is storable: {@code >= 0}, at most 2 decimal places, at most 10 integer digits. */
    public static boolean isValid(BigDecimal amount) {
        if (amount.signum() < 0) {
            return false;
        }

        BigDecimal stripped = amount.signum() == 0 ? BigDecimal.ZERO : amount.stripTrailingZeros();
        return stripped.scale() <= SCALE && stripped.precision() - stripped.scale() <= MAX_INTEGER_DIGITS;
    }

    /**
     * The amount with scale 2; no rounding is done, so the amount must be {@link #isValid} (an
     * {@link ArithmeticException} otherwise).
     */
    public static BigDecimal normalize(BigDecimal amount) {
        return amount.setScale(SCALE, RoundingMode.UNNECESSARY);
    }

    /** Whether the text is three capital ASCII letters (the ISO 4217 shape; the list of codes is not checked). */
    public static boolean isCurrencyCode(String currency) {
        return currency.length() == CURRENCY_LENGTH && currency.chars().allMatch(c -> c >= 'A' && c <= 'Z');
    }

    /** A derived amount rounded to two places with {@link #ROUNDING}. */
    public static BigDecimal round(BigDecimal amount) {
        return amount.setScale(SCALE, ROUNDING);
    }
}
