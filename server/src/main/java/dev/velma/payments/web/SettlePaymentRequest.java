package dev.velma.payments.web;

import dev.velma.payments.PaymentLimits;
import dev.velma.payments.SettleCommand;
import dev.velma.payments.domain.OccurrenceStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The body of settling a payment by hand. */
record SettlePaymentRequest(
        @Schema(
                description = "PAID_MANUAL or SKIPPED; AUTO_SETTLED is never accepted (400)",
                requiredMode = Schema.RequiredMode.REQUIRED,
                enumAsRef = true)
        @NotNull
        OccurrenceStatus status,

        @Schema(
                description = "The paid amount of PAID_MANUAL, at least 0; zero is valid; ignored for SKIPPED",
                example = "2450.00")
        @DecimalMin("0")
        @Digits(integer = PaymentLimits.AMOUNT_INTEGER_DIGITS, fraction = PaymentLimits.AMOUNT_FRACTION_DIGITS)
        @Nullable
        BigDecimal amount,

        @Schema(
                description = "The currency, three capital letters (ISO 4217)"
                        + "; the currency of the payment and then of its service when omitted; 400 when none is known",
                example = "PLN")
        @Pattern(regexp = PaymentLimits.CURRENCY_PATTERN)
        @Nullable
        String currency,

        @Schema(description = "The moment of payment; now when omitted") @Nullable
        Instant paidAt,

        @Schema(
                description = "The method paid with, not retired; the method chosen on the payment and then the"
                        + " default of its service when omitted. A single-use card is retired by this settlement")
        @Nullable
        UUID methodId,

        @Schema(
                description = "A plain-text note, up to " + PaymentLimits.NOTE_MAX_LENGTH + " characters"
                        + "; replaces the note when given",
                maxLength = PaymentLimits.NOTE_MAX_LENGTH)
        @Size(max = PaymentLimits.NOTE_MAX_LENGTH)
        @Nullable
        String note) {

    SettleCommand toCommand() {
        return new SettleCommand(status, amount, currency, paidAt, methodId, note);
    }
}
