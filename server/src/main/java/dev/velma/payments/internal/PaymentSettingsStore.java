package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.payments.PaymentSettings;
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

    private final SettingsChanges changes;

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

        changes.cancelStale(person, before, values);
        PaymentSettingsEntity entity = settings.findByPersonId(personId)
                .map(existing -> {
                    existing.apply(values);
                    return existing;
                })
                .orElseGet(() -> new PaymentSettingsEntity(personId, values));

        PaymentSettingsEntity saved = settings.saveAndFlush(entity);
        return saved.toSettings();
    }
}
