package dev.velma.identity.internal;

import dev.velma.identity.IdentityLink;
import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence steps of the identity module; each call is its own transaction. */
@Component
@RequiredArgsConstructor
public class PersonStore {

    private final PersonRepository persons;

    private final IdentityLinkRepository links;

    @Transactional(readOnly = true)
    public Optional<Person> findByLink(IdentityLink link) {
        return links.findByIssuerAndSubject(link.issuer(), link.subject()).map(stored -> toPerson(stored.getPerson()));
    }

    @Transactional(readOnly = true)
    public Optional<Person> find(PersonId id) {
        return persons.findById(id.value()).map(PersonStore::toPerson);
    }

    @Transactional(readOnly = true)
    public Optional<String> findTimeZone(PersonId id) {
        return persons.findById(id.value()).flatMap(person -> Optional.ofNullable(person.getTimeZone()));
    }

    /** Stores the zone of the person; null clears it back to the instance default. */
    @Transactional
    public void setTimeZone(PersonId id, @Nullable String timeZone) {
        persons.findById(id.value()).ifPresent(person -> person.changeTimeZone(timeZone));
    }

    @Transactional(readOnly = true)
    public Optional<String> findLanguage(PersonId id) {
        return persons.findById(id.value()).flatMap(person -> Optional.ofNullable(person.getLanguage()));
    }

    /** Stores the language of the person; null means the person has not chosen one. */
    @Transactional
    public void setLanguage(PersonId id, @Nullable String language) {
        persons.findById(id.value()).ifPresent(person -> person.changeLanguage(language));
    }

    @Transactional
    public Person create(IdentityLink link, String displayName, @Nullable String language, Instant createdAt) {
        PersonEntity person = persons.save(new PersonEntity(UUID.randomUUID(), displayName, language, createdAt));
        IdentityLinkEntity stored = new IdentityLinkEntity(UUID.randomUUID(), person, link.issuer(), link.subject());
        links.saveAndFlush(stored);
        return toPerson(person);
    }

    private static Person toPerson(PersonEntity entity) {
        return new Person(new PersonId(entity.getId()), entity.getDisplayName(), entity.getCreatedAt());
    }
}
