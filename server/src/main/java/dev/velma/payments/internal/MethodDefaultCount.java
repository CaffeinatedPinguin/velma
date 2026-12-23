package dev.velma.payments.internal;

import java.util.UUID;

/** One row of the default-method count query: in how many services a method is the default. */
public record MethodDefaultCount(UUID methodId, long count) {}
