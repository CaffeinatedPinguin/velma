package dev.velma.payments.internal;

import dev.velma.payments.domain.PaymentAmounts;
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
        @Nullable String note) {

    /** The amount rounded to its stored scale; {@code null} stays unknown. */
    static @Nullable BigDecimal normalized(@Nullable BigDecimal amount) {
        return amount == null ? null : PaymentAmounts.normalize(amount);
    }
}
