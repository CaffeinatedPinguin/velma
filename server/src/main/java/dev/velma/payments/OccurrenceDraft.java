package dev.velma.payments;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The input of a one-off or an additional payment. The constructor is the single place a title and a
 * note become their stored form.
 *
 * @param amount the amount, at least 0 with two decimals; {@code null} means unknown, never zero
 * @param currency three capital letters; an additional payment falls back to its service, and an amount
 *     needs one of them
 * @param dueDate the due date; without it the payment waits for an invoice
 * @param methodId the method chosen now, suggested again when the payment is settled
 */
public record OccurrenceDraft(
        String title,
        @Nullable BigDecimal amount,
        @Nullable String currency,
        @Nullable LocalDate dueDate,
        @Nullable UUID methodId,
        @Nullable String note) {

    public OccurrenceDraft {
        title = title.strip();
        note = note == null || note.isBlank() ? null : note.strip();
    }
}
