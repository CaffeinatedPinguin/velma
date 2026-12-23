package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.payments.PaymentSettings;
import dev.velma.payments.ServiceReminders;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ReminderMode;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.payments.domain.ReminderSetting;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence of the payment reminder settings; one row per person, created by the first write. */
@Component
@RequiredArgsConstructor
public class PaymentSettingsStore {

    private final PaymentSettingsRepository settings;

    private final PersonService persons;

    private final PaymentServiceRepository services;

    private final PaymentMethodRepository methods;

    private final ReminderCancellations cancellations;

    /** The stored settings; empty when the person never saved any. A read never creates the row. */
    @Transactional(readOnly = true)
    public Optional<PaymentSettings> find(PersonId person) {
        return settings.findByPersonId(person.value()).map(PaymentSettingsEntity::toSettings);
    }

    /** Creates the row on the first write and updates it afterwards; the stored row is returned. */
    @Transactional
    public PaymentSettings save(PersonId person, PaymentSettings values) {
        // Lock order from ADR 0003: the person row first. Two concurrent first writes serialise
        // here, so the second one reads the committed row and updates it instead of inserting.
        persons.lock(person);
        UUID personId = person.value();
        PaymentSettings before = settings.findByPersonId(personId)
                .map(PaymentSettingsEntity::toSettings)
                .orElseGet(PaymentSettings::defaults);
        cancelStale(person, before, values);
        PaymentSettingsEntity entity = settings.findByPersonId(personId)
                .map(existing -> {
                    existing.apply(values);
                    return existing;
                })
                .orElseGet(() -> new PaymentSettingsEntity(personId, values));
        PaymentSettingsEntity saved = settings.saveAndFlush(entity);
        return saved.toSettings();
    }

    /**
     * A kind that was on and is now off or has other days makes the pending deliveries of the objects that
     * follow the setting stale: the services that inherit the kind, the payments outside any service and the
     * cards that inherit it. Objects with an own override are left alone.
     */
    private void cancelStale(PersonId person, PaymentSettings before, PaymentSettings after) {
        boolean dueSoon = stale(before.dueSoon(), after.dueSoon());
        boolean missing = stale(before.missingInvoice(), after.missingInvoice());
        boolean end = stale(before.serviceEnd(), after.serviceEnd());
        boolean card = stale(before.cardExpiry(), after.cardExpiry());
        if (dueSoon) {
            cancellations.offScheduleDueSoon(person);
        }
        if (dueSoon || missing || end) {
            for (PaymentServiceEntity service : services.findAllByPersonId(person.value())) {
                ServiceReminders reminders = service.reminders();
                cancelInherited(person, service.getId(), ReminderKind.DUE_SOON, dueSoon, reminders.dueSoon());
                cancelInherited(
                        person, service.getId(), ReminderKind.MISSING_INVOICE, missing, reminders.missingInvoice());
                cancelInherited(person, service.getId(), ReminderKind.SERVICE_END, end, reminders.serviceEnd());
            }
        }
        if (card) {
            for (PaymentMethodEntity method : methods.findAllByPersonId(person.value())) {
                ReminderMode mode = method.getExpiryReminderMode();
                if (mode == null || mode == ReminderMode.INHERIT) {
                    cancellations.card(person, method.getId());
                }
            }
        }
    }

    private void cancelInherited(
            PersonId person, UUID serviceId, ReminderKind kind, boolean stale, ReminderOverride override) {
        if (stale && override.mode() == ReminderMode.INHERIT) {
            cancellations.serviceKinds(person, serviceId, List.of(kind));
        }
    }

    private static boolean stale(ReminderSetting before, ReminderSetting after) {
        return before.enabled() && (!after.enabled() || before.days() != after.days());
    }
}
