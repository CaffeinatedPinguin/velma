package dev.velma.payments.web;

import dev.velma.payments.OccurrenceDraft;
import dev.velma.payments.PaymentLimits;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The body of adding a payment to a service outside its rhythm; the tags come from the service. */
record NewServicePaymentRequest(
        @Schema(
                description = "The title; edges are trimmed",
                example = "Extra settlement",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = PaymentLimits.NAME_MIN_LENGTH,
                maxLength = PaymentLimits.TITLE_MAX_LENGTH)
        @NotNull
        String title,

        @Schema(
                description = "The amount, at least 0 with two decimals; empty means unknown, never zero",
                example = "45.00")
        @DecimalMin("0")
        @Digits(integer = PaymentLimits.AMOUNT_INTEGER_DIGITS, fraction = PaymentLimits.AMOUNT_FRACTION_DIGITS)
        @Nullable
        BigDecimal amount,

        @Schema(
                description =
                        "The currency, three capital letters (ISO 4217)" + "; the currency of the service when omitted",
                example = "PLN")
        @Pattern(regexp = PaymentLimits.CURRENCY_PATTERN)
        @Nullable
        String currency,

        @Schema(description = "The due date; without it the payment waits for an invoice") @Nullable
        LocalDate dueDate,

        @Schema(description = "The method chosen now and suggested again at the settlement; not retired") @Nullable
        UUID methodId,

        @Schema(
                description = "A plain-text note, up to " + PaymentLimits.NOTE_MAX_LENGTH + " characters",
                maxLength = PaymentLimits.NOTE_MAX_LENGTH)
        @Size(max = PaymentLimits.NOTE_MAX_LENGTH)
        @Nullable
        String note) {

    OccurrenceDraft toDraft() {
        return new OccurrenceDraft(title, amount, currency, dueDate, methodId, note);
    }
}
