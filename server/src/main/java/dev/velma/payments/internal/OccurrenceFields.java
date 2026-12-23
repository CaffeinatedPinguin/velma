package dev.velma.payments.internal;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The validated fields of a new one-off or additional payment as the entity stores them. */
record OccurrenceFields(
        String title,
        @Nullable BigDecimal amount,
        @Nullable String currency,
        @Nullable LocalDate dueDate,
        @Nullable UUID chosenMethodId,
        @Nullable String note) {}
