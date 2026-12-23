package dev.velma.payments.web;

import dev.velma.payments.PaymentSettings;
import io.swagger.v3.oas.annotations.media.Schema;

/** The payment reminder settings as the API returns them; defaults when the person never saved any. */
record PaymentSettingsResponse(
        @Schema(description = "Reminder before the due date", requiredMode = Schema.RequiredMode.REQUIRED)
        ReminderRuleBody dueSoon,

        @Schema(
                description = "Reminder for a period that still has no invoice",
                requiredMode = Schema.RequiredMode.REQUIRED)
        ReminderRuleBody missingInvoice,

        @Schema(description = "Reminder before the end of a service", requiredMode = Schema.RequiredMode.REQUIRED)
        ReminderRuleBody serviceEnd,

        @Schema(description = "Reminder before a card expires", requiredMode = Schema.RequiredMode.REQUIRED)
        ReminderRuleBody cardExpiry) {

    static PaymentSettingsResponse from(PaymentSettings settings) {
        ReminderRuleBody dueSoon = ReminderRuleBody.from(settings.dueSoon());
        ReminderRuleBody missingInvoice = ReminderRuleBody.from(settings.missingInvoice());
        ReminderRuleBody serviceEnd = ReminderRuleBody.from(settings.serviceEnd());
        ReminderRuleBody cardExpiry = ReminderRuleBody.from(settings.cardExpiry());

        return new PaymentSettingsResponse(dueSoon, missingInvoice, serviceEnd, cardExpiry);
    }
}
