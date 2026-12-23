package dev.velma.payments.domain;

import org.jspecify.annotations.Nullable;

/**
 * The override of one reminder kind on a service or a method.
 *
 * @param mode inherit, custom or off
 * @param days N for {@link ReminderMode#CUSTOM} (0 to {@link #MAX_DAYS}); ignored otherwise
 */
public record ReminderOverride(ReminderMode mode, @Nullable Integer days) {

    /** The largest N. */
    public static final int MAX_DAYS = 365;

    /** Follow the setting of the person. */
    public static final ReminderOverride INHERIT = new ReminderOverride(ReminderMode.INHERIT, null);

    /** Never create the kind. */
    public static final ReminderOverride OFF = new ReminderOverride(ReminderMode.OFF, null);

    public ReminderOverride {
        if (mode == ReminderMode.CUSTOM) {
            if (days == null) {
                throw new IllegalArgumentException("CUSTOM needs days");
            }

            requireDays(days);
        }
    }

    /**
     * Whether the mode and the days agree: only {@code CUSTOM} carries days. The constructor already
     * guards the range of the days of a {@code CUSTOM} override.
     */
    public boolean isConsistent() {
        return mode == ReminderMode.CUSTOM || days == null;
    }

    /** A custom number of days. */
    public static ReminderOverride custom(int days) {
        return new ReminderOverride(ReminderMode.CUSTOM, days);
    }

    static void requireDays(int days) {
        if (days < 0 || days > MAX_DAYS) {
            throw new IllegalArgumentException("days must be between 0 and " + MAX_DAYS);
        }
    }
}
