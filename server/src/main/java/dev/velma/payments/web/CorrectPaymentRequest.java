package dev.velma.payments.web;

import dev.velma.payments.OccurrenceCorrection;
import dev.velma.payments.PaymentLimits;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/** The body of correcting a payment: every field is replaced; the period and the rhythm never move. */
record CorrectPaymentRequest(
        @Schema(
                description = "The amount, at least 0 with two decimals; empty means unknown, never zero"
                        + "; a paid payment keeps an amount",
                example = "89.00")
        @DecimalMin("0")
        @Digits(integer = PaymentLimits.AMOUNT_INTEGER_DIGITS, fraction = PaymentLimits.AMOUNT_FRACTION_DIGITS)
        @Nullable
        BigDecimal amount,

        @Schema(
                description = "The currency, three capital letters (ISO 4217)" + "; the current currency when omitted",
                example = "PLN")
        @Pattern(regexp = PaymentLimits.CURRENCY_PATTERN)
        @Nullable
        String currency,

        @Schema(
                description = "The due date; setting it moves AWAITING_INVOICE to EXPECTED, removing it of an open"
                        + " payment the other way; a paid or skipped payment keeps its state")
        @Nullable
        LocalDate dueDate,

        @Schema(
                description = "A plain-text note, up to " + PaymentLimits.NOTE_MAX_LENGTH + " characters"
                        + "; empty clears it",
                maxLength = PaymentLimits.NOTE_MAX_LENGTH)
        @Size(max = PaymentLimits.NOTE_MAX_LENGTH)
        @Nullable
        String note) {

    OccurrenceCorrection toCorrection() {
        return new OccurrenceCorrection(amount, currency, dueDate, note);
    }
}
