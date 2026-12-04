package dev.velma.identity;

import dev.velma.identity.internal.PersonStore;
import dev.velma.identity.profile.Language;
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
            person = store.create(link, displayName, language == null ? null : language.name());
        } catch (DataIntegrityViolationException exception) {
            person = store.findByLink(link).orElseThrow(() -> exception);
        }
        return person;
    }

    public Optional<Person> find(PersonId id) {
        return store.find(id);
    }

    /**
     * Locks the person row until the caller's transaction ends; modules use it as the per-person
     * write mutex. The caller must already run in a transaction.
     */
    public void lock(PersonId id) {
        store.lock(id);
    }
}
