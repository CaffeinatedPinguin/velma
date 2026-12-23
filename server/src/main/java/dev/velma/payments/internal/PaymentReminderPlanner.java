package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.payments.PaymentReminderProperties;
import dev.velma.payments.PaymentSettings;
import dev.velma.payments.PaymentSettingsService;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Plans every reminder of one person inside the horizon: the automatic kinds of each service, of each
 * one-off payment and of each card, and "remind me later". Each object is planned in its own transaction
 * under its own row lock; a failure of one object is logged and does not stop the others. The run is
 * idempotent: the deduplication keys of {@link dev.velma.payments.domain.ReminderPolicy} make a repeated or
 * concurrent run create nothing twice.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentReminderPlanner {

    private final PaymentServiceRepository services;

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentMethodRepository methods;

    private final ServiceReminderPlanner servicePlanner;

    private final OneOffReminderPlanner oneOffPlanner;

    private final CardReminderPlanner cardPlanner;

    private final PaymentSettingsService settings;

    private final ProfileService profiles;

    private final PaymentReminderProperties properties;

    private final Clock clock;

    /** Plans the person's reminders and returns how many deliveries were handed to the notification module. */
    public int plan(PersonId person) {
        ZoneId zone = profiles.effectiveZone(person);
        Instant now = clock.instant();
        PaymentSettings current = settings.get(person);
        var context = new ReminderContext(
                person,
                zone,
                now.atZone(zone).toLocalDate(),
                now,
                current,
                properties.horizonDays(),
                properties.pastWindow());
        UUID owner = person.value();
        return planAll(services.findIdsByPersonId(owner), context, servicePlanner::plan)
                + planAll(occurrences.findOpenOneOffIds(owner), context, oneOffPlanner::plan)
                + planAll(methods.findReminderCardIds(owner), context, cardPlanner::plan);
    }

    private static int planAll(List<UUID> ids, ReminderContext context, Planner planner) {
        int planned = 0;
        for (UUID id : ids) {
            try {
                planned += planner.plan(id, context);
            } catch (RuntimeException failure) {
                log.warn("Could not plan the payment reminders of object {}.", id, failure);
            }
        }
        return planned;
    }

    /** Plans one object under its lock. */
    @FunctionalInterface
    private interface Planner {
        int plan(UUID id, ReminderContext context);
    }
}
