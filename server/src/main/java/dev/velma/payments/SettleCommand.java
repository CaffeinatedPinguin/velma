package dev.velma.payments;

import dev.velma.payments.domain.OccurrenceStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * A manual settlement. Only {@code PAID_MANUAL} and {@code SKIPPED} are targets; {@code AUTO_SETTLED}
 * never comes from the API.
 *
 * @param amount the paid amount of {@code PAID_MANUAL}, at least 0 (zero is valid); ignored for {@code SKIPPED}
 * @param currency the currency of the payment; the occurrence's and then the service's currency when omitted
 * @param paidAt the moment of payment; now when omitted
 * @param methodId the method the payment is made with; the one chosen on the payment and then the default
 *     of the service when omitted
 * @param note replaces the note of the payment when given
 */
public record SettleCommand(
        OccurrenceStatus target,
        @Nullable BigDecimal amount,
        @Nullable String currency,
        @Nullable Instant paidAt,
        @Nullable UUID methodId,
        @Nullable String note) {

    public SettleCommand {
        note = note == null || note.isBlank() ? null : note.strip();
    }
}
