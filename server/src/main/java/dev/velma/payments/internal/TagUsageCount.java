package dev.velma.payments.internal;

import java.util.UUID;

/** One row of the payment usage query: the number of payment records of a tag. */
public record TagUsageCount(UUID tagId, long count) {}
