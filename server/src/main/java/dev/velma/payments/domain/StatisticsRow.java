package dev.velma.payments.domain;

import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * One row of a statistics table.
 *
 * @param serviceId the service, or null for the row of one-off payments
 * @param months one total per month of the window, in order
 * @param total the sum over the window
 */
public record StatisticsRow(@Nullable UUID serviceId, List<AmountTotal> months, AmountTotal total) {}
