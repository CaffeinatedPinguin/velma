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
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The body of adding a one-off payment: no service, so it carries its own title and tags. */
record NewOneOffPaymentRequest(
        @Schema(
                description = "The title; edges are trimmed",
                example = "Bicycle insurance",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = PaymentLimits.NAME_MIN_LENGTH,
                maxLength = PaymentLimits.TITLE_MAX_LENGTH)
        @NotNull
        String title,

        @Schema(
                description = "The amount, at least 0 with two decimals; empty means unknown, never zero",
                example = "180.00")
        @DecimalMin("0")
        @Digits(integer = PaymentLimits.AMOUNT_INTEGER_DIGITS, fraction = PaymentLimits.AMOUNT_FRACTION_DIGITS)
        @Nullable
        BigDecimal amount,

        @Schema(
                description = "The currency, three capital letters (ISO 4217)" + "; required with an amount",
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
        String note,

        @Schema(description = "The ids of the person's tags; none when omitted")
        @Size(max = PaymentLimits.SERVICE_TAGS_MAX)
        @Nullable
        List<UUID> tagIds) {

    OccurrenceDraft toDraft() {
        return new OccurrenceDraft(title, amount, currency, dueDate, methodId, note);
    }

    List<UUID> tags() {
        return tagIds == null ? List.of() : tagIds;
    }
}
