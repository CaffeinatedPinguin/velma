package dev.velma.payments.web;

import dev.velma.payments.PaymentLimits;
import dev.velma.payments.PaymentMethod;
import dev.velma.payments.PaymentMethodType;
import dev.velma.payments.domain.ReminderMode;
import dev.velma.payments.domain.ReminderOverride;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** One payment method as the API returns it. */
record PaymentMethodResponse(
        @Schema(description = "The method id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(description = "The kind of the method", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        PaymentMethodType type,

        @Schema(
                description = "The stored method name",
                example = "Main card",
                requiredMode = Schema.RequiredMode.REQUIRED,
                maxLength = PaymentLimits.NAME_MAX_LENGTH)
        String name,

        @Schema(
                description = "Whether the method is out of every choice while its history stays",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean retired,

        @Schema(
                description = "Whether the card is spent on its first settlement",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean singleUse,

        @Schema(description = "The last four digits of a card; null when not set", example = "4242") @Nullable
        String lastFour,

        @Schema(description = "The month of the last valid day of a card, 1-12; null when not set") @Nullable
        Integer expiryMonth,

        @Schema(description = "The year of the last valid day of a card; null when not set") @Nullable
        Integer expiryYear,

        @Schema(
                description = "The last day the card is valid, the end of its expiry month; the client counts the"
                        + " days left from the person's own business date. Null when no expiry is set")
        @Nullable
        LocalDate expiresOn,

        @Schema(description = "The bank name of a bank account; null when not set") @Nullable
        String bankName,

        @Schema(description = "The PayPal e-mail address; null when not set") @Nullable
        String paypalEmail,

        @Schema(description = "The card expiry reminder mode; null for every kind but CARD", enumAsRef = true) @Nullable
        ReminderMode expiryReminderMode,

        @Schema(description = "The days before the expiry; set only for the CUSTOM mode") @Nullable
        Integer expiryReminderDays,

        @Schema(
                description = "In how many services the method is the default",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int defaultServiceCount,

        @Schema(
                description = "Whether a settlement used the method, so its type, last four digits, expiry and"
                        + " single-use flag cannot change (409 PAYMENT_METHOD_IN_USE); the name stays editable",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean identityLocked,

        @Schema(description = "When a retired single-use card was used: the moment of its settlement; null otherwise")
        @Nullable
        Instant usedAt) {

    static PaymentMethodResponse from(PaymentMethod method) {
        YearMonth expiry = method.expiry();
        ReminderOverride reminder = method.expiryReminder();

        return new PaymentMethodResponse(
                method.id(),
                method.type(),
                method.name(),
                method.retired(),
                method.singleUse(),
                method.lastFour(),
                expiry == null ? null : expiry.getMonthValue(),
                expiry == null ? null : expiry.getYear(),
                method.expiresOn(),
                method.bankName(),
                method.paypalEmail(),
                reminder == null ? null : reminder.mode(),
                reminder == null ? null : reminder.days(),
                method.defaultServiceCount(),
                method.identityLocked(),
                method.usedAt());
    }
}
