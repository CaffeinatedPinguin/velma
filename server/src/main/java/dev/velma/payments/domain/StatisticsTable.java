package dev.velma.payments.domain;

import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * The settled amounts of one currency: a row per service, the one-off row last, and the totals.
 *
 * @param currency the ISO 4217 code; null collects the occurrences that have no currency yet
 * @param rows the rows, services in order of first appearance in the input
 * @param monthTotals the "total" row: one sum per month of the window
 * @param grandTotal the sum over the window
 */
public record StatisticsTable(
        @Nullable String currency, List<StatisticsRow> rows, List<AmountTotal> monthTotals, AmountTotal grandTotal) {}
