package dev.velma.payments.web;

import dev.velma.payments.ServiceReminders;
import dev.velma.payments.domain.ReminderOverride;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import org.jspecify.annotations.Nullable;

/** The reminder overrides of a service; a kind that is left out follows the settings of the person. */
record ServiceRemindersBody(
        @Schema(description = "The reminder before the due date; INHERIT when omitted") @Valid @Nullable
        ReminderOverrideBody dueSoon,

        @Schema(description = "The reminder for a period without an invoice; INHERIT when omitted") @Valid @Nullable
        ReminderOverrideBody missingInvoice,

        @Schema(description = "The reminder before the end of the service; INHERIT when omitted") @Valid @Nullable
        ReminderOverrideBody serviceEnd) {

    private static final String DAYS_POINTER = "/reminders/%s/days";

    static ServiceRemindersBody from(ServiceReminders reminders) {
        var dueSoon = ReminderOverrideBody.from(reminders.dueSoon());
        var missingInvoice = ReminderOverrideBody.from(reminders.missingInvoice());
        var serviceEnd = ReminderOverrideBody.from(reminders.serviceEnd());

        return new ServiceRemindersBody(dueSoon, missingInvoice, serviceEnd);
    }

    /** The reminders of a request body that may leave the whole object out. */
    static ServiceReminders toReminders(@Nullable ServiceRemindersBody body) {
        if (body == null) {
            return ServiceReminders.INHERIT;
        }

        return new ServiceReminders(
                override(body.dueSoon, "dueSoon"),
                override(body.missingInvoice, "missingInvoice"),
                override(body.serviceEnd, "serviceEnd"));
    }

    private static ReminderOverride override(@Nullable ReminderOverrideBody body, String kind) {
        return body == null ? ReminderOverride.INHERIT : body.toOverride(DAYS_POINTER.formatted(kind));
    }
}
