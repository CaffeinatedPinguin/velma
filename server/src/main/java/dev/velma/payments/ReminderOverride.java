package dev.velma.payments;

import org.jspecify.annotations.Nullable;

/**
 * One record's own choice for a reminder: {@code INHERIT} and {@code OFF} carry no days, {@code
 * CUSTOM} carries 0–365 days. The same rule serves every record that can override a reminder.
 */
public record ReminderOverride(ReminderMode mode, @Nullable Integer days) {

    /** The override that follows the person's settings. */
    public static final ReminderOverride INHERIT = new ReminderOverride(ReminderMode.INHERIT, null);

    /** Whether the mode and the days agree: only {@code CUSTOM} has days, and they are within the range. */
    public boolean isConsistent() {
        if (mode != ReminderMode.CUSTOM) {
            return days == null;
        }
        return days != null && days >= PaymentLimits.REMINDER_DAYS_MIN && days <= PaymentLimits.REMINDER_DAYS_MAX;
    }
}
