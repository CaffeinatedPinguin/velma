package dev.velma.payments.domain;

/**
 * The progress of a month: paid occurrences among all real occurrences of the month, skipped ones
 * included in the total. Virtual projections are not counted.
 *
 * @param settled the occurrences paid manually or automatically
 * @param total every stored occurrence of the month
 */
public record MonthProgress(int settled, int total) {}
