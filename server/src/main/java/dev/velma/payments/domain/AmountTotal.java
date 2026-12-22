package dev.velma.payments.domain;

import java.math.BigDecimal;
import org.jspecify.annotations.Nullable;

/**
 * A sum of amounts that keeps unknown amounts apart. An unknown amount is never added as 0: it is
 * counted in {@code unknownCount}, which marks the sum as incomplete. A known zero counts in
 * {@code knownCount}, so "no data" (nothing counted) differs from "a real zero".
 *
 * @param known the sum of the known amounts
 * @param knownCount how many known amounts the sum holds
 * @param unknownCount how many amounts were unknown
 */
public record AmountTotal(BigDecimal known, int knownCount, int unknownCount) {

    private static final AmountTotal EMPTY = new AmountTotal(BigDecimal.ZERO.setScale(PaymentAmounts.SCALE), 0, 0);

    /** A total that holds nothing. */
    public static AmountTotal empty() {
        return EMPTY;
    }

    /** This total with one more amount; null counts as unknown. */
    public AmountTotal withAmount(@Nullable BigDecimal amount) {
        return amount == null
                ? new AmountTotal(known, knownCount, unknownCount + 1)
                : new AmountTotal(known.add(amount), knownCount + 1, unknownCount);
    }

    /** The sum of two totals. */
    public AmountTotal plus(AmountTotal other) {
        return new AmountTotal(
                known.add(other.known), knownCount + other.knownCount, unknownCount + other.unknownCount);
    }

    /** Whether at least one amount was unknown, so {@link #known} is only a part of the real sum. */
    public boolean incomplete() {
        return unknownCount > 0;
    }

    /** Whether anything, known or unknown, was counted. */
    public boolean hasData() {
        return knownCount + unknownCount > 0;
    }
}
