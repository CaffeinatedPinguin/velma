package dev.velma.payments;

/**
 * The outcome of one automatic settling run of one person.
 *
 * @param settled how many occurrences this run settled
 * @param more whether due occurrences are left because the batch limit was reached; run again to continue
 */
public record AutoSettleResult(int settled, boolean more) {}
