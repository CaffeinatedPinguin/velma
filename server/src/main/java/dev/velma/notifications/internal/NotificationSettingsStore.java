package dev.velma.notifications.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence of the Pushover settings; one row per person (ADR 0013). */
@Component
@RequiredArgsConstructor
public class NotificationSettingsStore {

    private final NotificationSettingRepository settings;

    private final PersonService persons;

    @Transactional(readOnly = true)
    public Optional<StoredPushoverSetting> find(PersonId person) {
        return settings.findByPersonId(person.value()).map(NotificationSettingsStore::stored);
    }

    private static StoredPushoverSetting stored(NotificationSettingEntity setting) {
        String applicationToken = setting.getApplicationToken();
        String userKey = setting.getUserKey();

        return new StoredPushoverSetting(applicationToken, userKey);
    }

    @Transactional(readOnly = true)
    public boolean exists(PersonId person) {
        return settings.existsByPersonId(person.value());
    }

    @Transactional
    public void save(PersonId person, String applicationToken, String userKey) {
        // Lock order from ADR 0003: the person row first. Two concurrent first writes serialise
        // here, so the second one reads the committed row and updates it instead of inserting.
        persons.lock(person);
        UUID personId = person.value();
        settings.findByPersonId(personId)
                .ifPresentOrElse(
                        setting -> setting.update(applicationToken, userKey),
                        () -> settings.save(newSetting(personId, applicationToken, userKey)));
    }

    private static NotificationSettingEntity newSetting(UUID personId, String applicationToken, String userKey) {
        UUID id = UUID.randomUUID();
        return new NotificationSettingEntity(id, personId, applicationToken, userKey);
    }

    @Transactional
    public void delete(PersonId person) {
        settings.deleteByPersonId(person.value());
    }
}
