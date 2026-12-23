package dev.velma.payments.web;

import dev.velma.payments.PaymentLimits;
import dev.velma.payments.ServiceType;
import dev.velma.payments.SettleMode;
import dev.velma.payments.domain.ScheduleRule;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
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

/** The body of creating a service and of renewing one: the fields of the service and its first rhythm. */
record NewPaymentServiceRequest(
        @Schema(description = "SUBSCRIPTION or BILL", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        @NotNull
        ServiceType type,

        @Schema(
                description = "The title; edges are trimmed",
                example = "Electricity",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = PaymentLimits.NAME_MIN_LENGTH,
                maxLength = PaymentLimits.TITLE_MAX_LENGTH)
        @NotNull
        String title,

        @Schema(description = "A plain-text description", maxLength = PaymentLimits.DESCRIPTION_MAX_LENGTH)
        @Size(max = PaymentLimits.DESCRIPTION_MAX_LENGTH)
        @Nullable
        String description,

        @Schema(description = "The ids of the person's tags; none when omitted")
        @Size(max = PaymentLimits.SERVICE_TAGS_MAX)
        @Nullable
        List<UUID> tagIds,

        @Schema(
                description =
                        "The default payment method; it must be the person's, not retired and not a single-use card")
        @Nullable
        UUID defaultMethodId,

        @Schema(
                description = "The amount of one period, at least 0 with two decimals; empty means unknown, never zero",
                example = "186.40")
        @DecimalMin("0")
        @Digits(integer = PaymentLimits.AMOUNT_INTEGER_DIGITS, fraction = PaymentLimits.AMOUNT_FRACTION_DIGITS)
        @Nullable
        BigDecimal defaultAmount,

        @Schema(
                description = "The currency, three capital letters (ISO 4217); required with an amount",
                example = "PLN")
        @Pattern(regexp = PaymentLimits.CURRENCY_PATTERN)
        @Nullable
        String currency,

        @Schema(
                description = "MANUAL: the person marks payments; AUTO: velma marks them on the due date. MANUAL when"
                        + " omitted",
                enumAsRef = true)
        @Nullable
        SettleMode settleMode,

        @Schema(
                description = "Information only: the provider renews the service by itself. True when omitted; false"
                        + " needs an end date")
        @Nullable
        Boolean autoRenew,

        @Schema(description = "The last day periods are generated for; the service stays active through it") @Nullable
        LocalDate endDate,

        @Schema(description = "The provider and transfer data") @Valid @Nullable
        ProviderBody provider,

        @Schema(description = "The reminder overrides of the service") @Valid @Nullable
        ServiceRemindersBody reminders,

        @Schema(description = "The rhythm of the service", requiredMode = Schema.RequiredMode.REQUIRED) @NotNull @Valid
        ScheduleBody schedule)
        implements PaymentServiceFields {

    ScheduleRule toRule() {
        return schedule.toRule();
    }
}
