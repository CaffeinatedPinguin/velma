package dev.velma.identity.profile;

import dev.velma.identity.PersonId;
import dev.velma.identity.internal.PersonStore;
import java.time.ZoneId;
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
            return new TimeZoneSetting(null, defaultZone);
        }
        return new TimeZoneSetting(stored.getId(), stored.getId());
    }

    /** Stores the zone; the HTTP adapter has already checked that it names a supported zone. */
    public TimeZoneSetting setTimeZone(PersonId personId, String zone) {
        String stored = ZoneId.of(zone).getId();
        store.setTimeZone(personId, stored);
        return new TimeZoneSetting(stored, stored);
    }

    public void resetTimeZone(PersonId personId) {
        store.setTimeZone(personId, null);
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
        return new LanguageSetting(language, language);
    }

    public void resetLanguage(PersonId personId) {
        store.setLanguage(personId, null);
    }

    /** The language that notifications and messages use for the person; there is no request there. */
    public Language effectiveLanguage(PersonId personId) {
        return effectiveLanguage(personId, null);
    }

    /** The effective language, with the request language as the fallback when nothing is stored. */
    public Language effectiveLanguage(PersonId personId, @Nullable Language requested) {
        return effectiveLanguageOf(storedLanguage(personId), requested);
    }

    private @Nullable ZoneId storedZone(PersonId personId) {
        return store.findTimeZone(personId)
                .filter(TimeZoneNames::isValid)
                .map(ZoneId::of)
                .orElse(null);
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
