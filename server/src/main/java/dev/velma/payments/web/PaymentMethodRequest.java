package dev.velma.payments.web;

import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentLimits;
import dev.velma.payments.PaymentMethodDraft;
import dev.velma.payments.PaymentMethodType;
import dev.velma.payments.domain.ReminderMode;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.web.ApiException;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.YearMonth;
import org.jspecify.annotations.Nullable;

/**
 * The body of creating or replacing a payment method. The fields that do not suit the kind are
 * rejected by the service; no field can carry a full card number or a security code.
 */
record PaymentMethodRequest(
        @Schema(description = "The kind of the method", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        @NotNull
        PaymentMethodType type,

        @Schema(
                description = "The method name; edges are trimmed",
                example = "Main card",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = PaymentLimits.NAME_MIN_LENGTH,
                maxLength = PaymentLimits.NAME_MAX_LENGTH)
        @NotNull
        String name,

        @Schema(
                description = "A card that is spent on its first settlement; CARD only, false when omitted",
                requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        @Nullable
        Boolean singleUse,

        @Schema(description = "The last four digits of a card; CARD only", example = "4242")
        @Pattern(regexp = PaymentLimits.LAST_FOUR_PATTERN)
        @Nullable
        String lastFour,

        @Schema(description = "The month of the last day a card is valid, 1-12; CARD only; with expiryYear")
        @Min(PaymentLimits.EXPIRY_MONTH_MIN)
        @Max(PaymentLimits.EXPIRY_MONTH_MAX)
        @Nullable
        Integer expiryMonth,

        @Schema(description = "The year of the last day a card is valid; CARD only; with expiryMonth")
        @Min(PaymentLimits.EXPIRY_YEAR_MIN)
        @Max(PaymentLimits.EXPIRY_YEAR_MAX)
        @Nullable
        Integer expiryYear,

        @Schema(description = "The bank name; BANK_ACCOUNT only", maxLength = PaymentLimits.BANK_NAME_MAX_LENGTH)
        @Size(max = PaymentLimits.BANK_NAME_MAX_LENGTH)
        @Nullable
        String bankName,

        @Schema(
                description = "The PayPal e-mail address; PAYPAL only",
                maxLength = PaymentLimits.PAYPAL_EMAIL_MAX_LENGTH)
        @Email
        @Size(max = PaymentLimits.PAYPAL_EMAIL_MAX_LENGTH)
        @Nullable
        String paypalEmail,

        @Schema(
                description = "How the card expiry reminder behaves; CARD only, not for a single-use card;"
                        + " INHERIT when omitted",
                enumAsRef = true)
        @Nullable
        ReminderMode expiryReminderMode,

        @Schema(description = "The days before the expiry for CUSTOM; absent for INHERIT and OFF")
        @Min(PaymentLimits.REMINDER_DAYS_MIN)
        @Max(PaymentLimits.REMINDER_DAYS_MAX)
        @Nullable
        Integer expiryReminderDays) {

    PaymentMethodDraft toDraft() {
        return new PaymentMethodDraft(
                type, name, Boolean.TRUE.equals(singleUse), lastFour, expiry(), bankName, paypalEmail, reminder());
    }

    private @Nullable YearMonth expiry() {
        if (expiryMonth == null && expiryYear == null) {
            return null;
        }

        if (expiryMonth == null) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_EXPIRY_INCOMPLETE, "/expiryMonth");
        }

        if (expiryYear == null) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_EXPIRY_INCOMPLETE, "/expiryYear");
        }

        return YearMonth.of(expiryYear, expiryMonth);
    }

    private @Nullable ReminderOverride reminder() {
        if (expiryReminderMode == null && expiryReminderDays == null) {
            return null;
        }

        ReminderMode mode = expiryReminderMode == null ? ReminderMode.INHERIT : expiryReminderMode;
        if (mode == ReminderMode.CUSTOM && expiryReminderDays == null) {
            throw ApiException.atField(PaymentError.PAYMENT_REMINDER_OVERRIDE_INVALID, "/expiryReminderDays");
        }

        return new ReminderOverride(mode, expiryReminderDays);
    }
}
