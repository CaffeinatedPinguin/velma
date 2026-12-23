package dev.velma.identity.profile;

import dev.velma.identity.PersonId;
import dev.velma.identity.internal.PersonStore;
import java.time.ZoneId;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/** The stored and effective profile settings of one person, always scoped to that person. */
@Slf4j
@Service
@RequiredArgsConstructor
public class ProfileService {

    private final PersonStore store;

    private final TimeProperties properties;

    public TimeZoneSetting getTimeZone(PersonId personId) {
        ZoneId stored = storedZone(personId);
        if (stored == null) {
            String defaultZone = properties.zone().getId();
            return new TimeZoneSetting(null, defaultZone);
        }

        return new TimeZoneSetting(stored.getId(), stored.getId());
    }

    /** Stores the zone; the HTTP adapter has already checked that it names a supported zone. */
    public TimeZoneSetting setTimeZone(PersonId personId, String zone) {
        String stored = ZoneId.of(zone).getId();
        store.setTimeZone(personId, stored);
        log.info("Set the time zone {} of person {}.", stored, personId.value());

        return new TimeZoneSetting(stored, stored);
    }

    public void resetTimeZone(PersonId personId) {
        store.setTimeZone(personId, null);
        log.info("Reset the time zone of person {} to the instance default.", personId.value());
    }

    /** The zone that every date and time of the person is computed in. */
    public ZoneId effectiveZone(PersonId personId) {
        ZoneId stored = storedZone(personId);
        return stored == null ? properties.zone() : stored;
    }

    public LanguageSetting getLanguage(PersonId personId, @Nullable Language requested) {
        @Nullable Language stored = storedLanguage(personId);
        return new LanguageSetting(stored, effectiveLanguageOf(stored, requested));
    }

    public LanguageSetting setLanguage(PersonId personId, Language language) {
        store.setLanguage(personId, language.name());
        log.info("Set the language {} of person {}.", language, personId.value());

        return new LanguageSetting(language, language);
    }

    public void resetLanguage(PersonId personId) {
        store.setLanguage(personId, null);
        log.info("Reset the language of person {}.", personId.value());
    }

    /** The effective language, with the request language as the fallback when nothing is stored. */
    public Language effectiveLanguage(PersonId personId, @Nullable Language requested) {
        return effectiveLanguageOf(storedLanguage(personId), requested);
    }

    private @Nullable ZoneId storedZone(PersonId personId) {
        Optional<String> stored = store.findTimeZone(personId);
        if (stored.isPresent() && !TimeZoneNames.isValid(stored.get())) {
            log.warn(
                    "The stored time zone of person {} is not supported; using the instance default.",
                    personId.value());

            return null;
        }

        return stored.map(ZoneId::of).orElse(null);
    }

    private @Nullable Language storedLanguage(PersonId personId) {
        return store.findLanguage(personId).flatMap(Language::parse).orElse(null);
    }

    private static Language effectiveLanguageOf(@Nullable Language stored, @Nullable Language requested) {
        if (stored != null) {
            return stored;
        }

        return requested == null ? Language.PL : requested;
    }
}
