package dev.velma.payments.web;

import dev.velma.payments.PaymentLimits;
import dev.velma.payments.domain.ReminderSetting;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** One payment reminder as the API reads and writes it: whether it is on and how many days it counts. */
record ReminderRuleBody(
        @Schema(description = "Whether the reminder is on", requiredMode = Schema.RequiredMode.REQUIRED) @NotNull
        Boolean enabled,

        @Schema(
                description = "The number of days, 0 means the day itself",
                example = "3",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minimum = "" + PaymentLimits.REMINDER_DAYS_MIN,
                maximum = "" + PaymentLimits.REMINDER_DAYS_MAX)
        @NotNull
        @Min(PaymentLimits.REMINDER_DAYS_MIN)
        @Max(PaymentLimits.REMINDER_DAYS_MAX)
        Integer days) {

    static ReminderRuleBody from(ReminderSetting rule) {
        return new ReminderRuleBody(rule.enabled(), rule.days());
    }

    ReminderSetting toRule() {
        return new ReminderSetting(enabled, days);
    }
}
