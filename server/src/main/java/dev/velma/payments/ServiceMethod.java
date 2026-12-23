package dev.velma.payments;

import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The default payment method of a service as a list or a detail shows it. */
public record ServiceMethod(
        UUID id,
        String name,
        PaymentMethodType type,
        @Nullable String lastFour,
        boolean retired) {}
