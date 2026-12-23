package dev.velma.payments.internal;

import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * One row of the settlement usage query: how many settlements used a method and when the last of them was
 * paid. A method with a row is part of the settlement history.
 */
public record MethodSettlementUsage(
        UUID methodId, long count, @Nullable Instant lastPaidAt) {}
