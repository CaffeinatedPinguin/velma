package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentSettings;
import dev.velma.payments.ServiceReminders;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ReminderMode;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.payments.domain.ReminderSetting;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * What a change of the reminder settings of a person cancels, in the transaction of the change. A kind that
 * was on and is now off or has other days makes the pending deliveries of the objects that follow the setting
 * stale: the services that inherit the kind, the payments outside any service and the cards that inherit it.
 * Objects with an own override are left alone.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class SettingsChanges {

    private final PaymentServiceRepository services;

    private final PaymentMethodRepository methods;

    private final ReminderCancellations cancellations;

    void cancelStale(PersonId person, PaymentSettings before, PaymentSettings after) {
        boolean dueSoon = stale(before.dueSoon(), after.dueSoon());
        if (dueSoon) {
            cancellations.offScheduleDueSoon(person);
        }

        boolean missing = stale(before.missingInvoice(), after.missingInvoice());
        boolean end = stale(before.serviceEnd(), after.serviceEnd());
        if (dueSoon || missing || end) {
            log.debug(
                    "The settings of person {} made reminders stale: due soon {}, missing invoice {}, end {}.",
                    person.value(),
                    dueSoon,
                    missing,
                    end);

            cancelServices(person, new StaleKinds(dueSoon, missing, end));
        }

        if (stale(before.cardExpiry(), after.cardExpiry())) {
            log.debug("The settings of person {} made the card expiry reminders stale.", person.value());
            cancelCards(person);
        }
    }

    /** Which kinds of the services went stale. */
    private record StaleKinds(boolean dueSoon, boolean missingInvoice, boolean serviceEnd) {}

    private void cancelServices(PersonId person, StaleKinds stale) {
        for (PaymentServiceEntity service : services.findAllByPersonId(person.value())) {
            ServiceReminders reminders = service.reminders();
            UUID id = service.getId();
            if (stale.dueSoon()) {
                cancelInherited(person, id, ReminderKind.DUE_SOON, reminders.dueSoon());
            }

            if (stale.missingInvoice()) {
                cancelInherited(person, id, ReminderKind.MISSING_INVOICE, reminders.missingInvoice());
            }

            if (stale.serviceEnd()) {
                cancelInherited(person, id, ReminderKind.SERVICE_END, reminders.serviceEnd());
            }
        }
    }

    private void cancelCards(PersonId person) {
        for (PaymentMethodEntity method : methods.findAllByPersonId(person.value())) {
            ReminderMode mode = method.getExpiryReminderMode();
            if (mode == null || mode == ReminderMode.INHERIT) {
                cancellations.card(person, method.getId());
            }
        }
    }

    private void cancelInherited(PersonId person, UUID serviceId, ReminderKind kind, ReminderOverride override) {
        if (override.mode() == ReminderMode.INHERIT) {
            cancellations.serviceKinds(person, serviceId, List.of(kind));
        }
    }

    private static boolean stale(ReminderSetting before, ReminderSetting after) {
        return before.enabled() && (!after.enabled() || before.days() != after.days());
    }
}
