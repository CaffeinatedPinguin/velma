package dev.velma.payments.web;

import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentLimits;
import dev.velma.payments.domain.ReminderMode;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.web.ApiException;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.jspecify.annotations.Nullable;

/** The reminder override of one kind as the API reads and writes it: follow the settings, own days, or off. */
record ReminderOverrideBody(
        @Schema(
                description = "INHERIT follows the settings of the person, CUSTOM uses the days, OFF never reminds",
                requiredMode = Schema.RequiredMode.REQUIRED,
                enumAsRef = true)
        @NotNull
        ReminderMode mode,

        @Schema(description = "The days for CUSTOM, 0 means the day itself; absent for INHERIT and OFF")
        @Min(PaymentLimits.REMINDER_DAYS_MIN)
        @Max(PaymentLimits.REMINDER_DAYS_MAX)
        @Nullable
        Integer days) {

    static ReminderOverrideBody from(ReminderOverride override) {
        return new ReminderOverrideBody(override.mode(), override.days());
    }

    /** The override; CUSTOM without days is rejected here, because the model cannot hold it. */
    ReminderOverride toOverride(String pointer) {
        if (mode == ReminderMode.CUSTOM && days == null) {
            throw ApiException.atField(PaymentError.PAYMENT_REMINDER_OVERRIDE_INVALID, pointer);
        }

        return new ReminderOverride(mode, days);
    }
}
