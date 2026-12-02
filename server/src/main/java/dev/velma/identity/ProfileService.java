package dev.velma.identity;

import dev.velma.identity.internal.PersonStore;
import java.time.ZoneId;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/** The stored and effective profile settings of one person, always scoped to that person. */
@Service
@RequiredArgsConstructor
public class ProfileService {

    private final PersonStore store;

    private final TimeProperties properties;

    public TimeZoneSetting getTimeZone(PersonId personId) {
        ZoneId stored = storedZone(personId);
        if (stored == null) {
            String defaultZone = properties.zone().getId();
            return new TimeZoneSetting(null, defaultZone, TimeZoneSource.DEFAULT);
        }
        String zone = stored.getId();
        return new TimeZoneSetting(zone, zone, TimeZoneSource.PERSON);
    }

    public TimeZoneSetting setTimeZone(PersonId personId, String zone) {
        ZoneId parsed = TimeZoneNames.requireValid(zone);
        store.setTimeZone(personId, parsed.getId());
        return new TimeZoneSetting(parsed.getId(), parsed.getId(), TimeZoneSource.PERSON);
    }

    public void resetTimeZone(PersonId personId) {
        store.clearTimeZone(personId);
    }

    /** The zone that every date and time of the person is computed in. */
    public ZoneId effectiveZone(PersonId personId) {
        ZoneId stored = storedZone(personId);
        return stored == null ? properties.zone() : stored;
    }

    public LanguageSetting getLanguage(PersonId personId) {
        @Nullable Language stored = storedLanguage(personId);
        return new LanguageSetting(stored, effectiveLanguageOf(stored));
    }

    public LanguageSetting setLanguage(PersonId personId, String language) {
        Language parsed = Language.requireValid(language);
        store.setLanguage(personId, parsed.name());
        return new LanguageSetting(parsed, parsed);
    }

    public void resetLanguage(PersonId personId) {
        store.clearLanguage(personId);
    }

    /** The language that notifications and messages use for the person. */
    public Language effectiveLanguage(PersonId personId) {
        return effectiveLanguageOf(storedLanguage(personId));
    }

    private @Nullable ZoneId storedZone(PersonId personId) {
        return store.findTimeZone(personId)
                .filter(TimeZoneNames::isValid)
                .map(ZoneId::of)
                .orElse(null);
    }

    private @Nullable Language storedLanguage(PersonId personId) {
        Optional<Language> language = store.findLanguage(personId).flatMap(Language::parse);
        if (language.isEmpty()) {
            return null;
        }
        return language.get();
    }

    private static Language effectiveLanguageOf(@Nullable Language language) {
        return language == null ? Language.PL : language;
    }
}
