package dev.velma.payments;

import java.math.BigDecimal;
import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/**
 * The correction of a payment: the fields the person may change, all replaced. The title, the period, the
 * state, the moment of payment and the method are not corrected here.
 *
 * @param amount {@code null} means unknown; a paid payment keeps an amount
 * @param currency {@code null} keeps the current currency
 * @param dueDate {@code null} removes the due date of an open payment, which then waits for an invoice
 * @param note {@code null} clears the note
 */
public record OccurrenceCorrection(
        @Nullable BigDecimal amount,
        @Nullable String currency,
        @Nullable LocalDate dueDate,
        @Nullable String note) {

    public OccurrenceCorrection {
        note = note == null || note.isBlank() ? null : note.strip();
    }
}
