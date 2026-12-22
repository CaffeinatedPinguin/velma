package dev.velma.payments.domain;

/**
 * The setting of a person for one reminder kind. A kind is off by default.
 *
 * @param enabled whether the kind is created at all
 * @param days N, from 0 to {@link ReminderOverride#MAX_DAYS}
 */
public record ReminderSetting(boolean enabled, int days) {

    public ReminderSetting {
        ReminderOverride.requireDays(days);
    }
}
