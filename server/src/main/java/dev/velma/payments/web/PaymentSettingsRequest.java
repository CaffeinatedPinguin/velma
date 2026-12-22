package dev.velma.payments.web;

import dev.velma.payments.PaymentSettings;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/** The body of saving the payment reminder settings; one request carries the full set of rules. */
record PaymentSettingsRequest(
        @Schema(description = "Reminder before the due date", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull
        @Valid
        ReminderRuleBody dueSoon,

        @Schema(
                description = "Reminder for a period that still has no invoice",
                requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull
        @Valid
        ReminderRuleBody missingInvoice,

        @Schema(description = "Reminder before the end of a service", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull
        @Valid
        ReminderRuleBody serviceEnd,

        @Schema(description = "Reminder before a card expires", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull
        @Valid
        ReminderRuleBody cardExpiry) {

    PaymentSettings toSettings() {
        return new PaymentSettings(dueSoon.toRule(), missingInvoice.toRule(), serviceEnd.toRule(), cardExpiry.toRule());
    }
}
