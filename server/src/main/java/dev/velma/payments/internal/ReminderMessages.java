package dev.velma.payments.internal;

import java.util.UUID;

/** The frontend addresses a payment reminder opens. */
final class ReminderMessages {

    private static final String OCCURRENCE_URL = "/payments/occurrences/";

    private static final String SERVICE_URL = "/payments/services/";

    static final String METHODS_URL = "/payments/methods";

    private ReminderMessages() {}

    static String occurrenceUrl(UUID occurrenceId) {
        return OCCURRENCE_URL + occurrenceId;
    }

    static String serviceUrl(UUID serviceId) {
        return SERVICE_URL + serviceId;
    }
}
