package dev.velma.identity;

import dev.velma.identity.internal.PersonStore;
import dev.velma.identity.profile.Language;
import java.time.Clock;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

/** Resolves an external identity to a person; the first login creates the person. */
@Service
@RequiredArgsConstructor
public class PersonService {

    private final PersonStore store;

    private final Clock clock;

    /**
     * Finds the person of the link or creates one with the given language; a lost first-login race
     * re-reads the winner. The language applies only to a new person.
     */
    public Person signIn(IdentityLink link, String displayName, @Nullable Language language) {
        Optional<Person> existing = store.findByLink(link);
        if (existing.isPresent()) {
            return existing.get();
        }
        Person person;
        try {
            person = store.create(link, displayName, language == null ? null : language.name(), clock.instant());
        } catch (DataIntegrityViolationException exception) {
            person = store.findByLink(link).orElseThrow(() -> exception);
        }
        return person;
    }

    public Optional<Person> find(PersonId id) {
        return store.find(id);
    }
}
