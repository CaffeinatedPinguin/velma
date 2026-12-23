package dev.velma.payments;

import dev.velma.payments.domain.ReminderOverride;

/** The reminder overrides of one service; a kind that is not overridden follows the person's settings. */
public record ServiceReminders(ReminderOverride dueSoon, ReminderOverride missingInvoice, ReminderOverride serviceEnd) {

    /** Every kind follows the settings of the person. */
    public static final ServiceReminders INHERIT =
            new ServiceReminders(ReminderOverride.INHERIT, ReminderOverride.INHERIT, ReminderOverride.INHERIT);
}
