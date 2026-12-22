package dev.velma.payments.domain;

/** How a service or a method treats one reminder kind. */
public enum ReminderMode {
    /** Use the setting of the person. */
    INHERIT,
    /** Use the number of days of the override, whatever the setting of the person says. */
    CUSTOM,
    /** Never create this kind for the service or the method. */
    OFF
}
