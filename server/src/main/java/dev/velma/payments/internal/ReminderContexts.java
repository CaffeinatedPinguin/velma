package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.payments.PaymentReminderProperties;
import dev.velma.payments.PaymentSettingsService;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Reads what one planning run of one person needs: the zone, today in it, the settings and the limits. */
@Component
@RequiredArgsConstructor
class ReminderContexts {

    private final PaymentSettingsService settings;

    private final ProfileService profiles;

    private final PaymentReminderProperties properties;

    private final Clock clock;

    ReminderContext of(PersonId person) {
        ZoneId zone = profiles.effectiveZone(person);
        Instant now = clock.instant();
        var today = now.atZone(zone).toLocalDate();
        var current = settings.get(person);

        return new ReminderContext(
                person, zone, today, now, current, properties.horizonDays(), properties.pastWindow());
    }
}
