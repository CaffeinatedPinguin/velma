package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentSettings;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * What one planning run of one person reads once: the zone, today in it, the moment of the run, the
 * reminder settings and the operator limits.
 */
record ReminderContext(
        PersonId person,
        ZoneId zone,
        LocalDate today,
        Instant now,
        PaymentSettings settings,
        int horizonDays,
        Duration pastWindow) {}
