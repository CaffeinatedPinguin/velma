package dev.velma.identity.internal;

import dev.velma.identity.IdentityLink;
import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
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

    @Transactional
    public void setTimeZone(PersonId id, String timeZone) {
        persons.findById(id.value()).ifPresent(person -> person.changeTimeZone(timeZone));
    }

    @Transactional
    public void clearTimeZone(PersonId id) {
        persons.findById(id.value()).ifPresent(person -> person.changeTimeZone(null));
    }

    @Transactional(readOnly = true)
    public Optional<String> findLanguage(PersonId id) {
        return persons.findById(id.value()).flatMap(person -> Optional.ofNullable(person.getLanguage()));
    }

    @Transactional
    public void setLanguage(PersonId id, String language) {
        persons.findById(id.value()).ifPresent(person -> person.changeLanguage(language));
    }

    @Transactional
    public void clearLanguage(PersonId id) {
        persons.findById(id.value()).ifPresent(person -> person.changeLanguage(null));
    }

    @Transactional
    public Person create(IdentityLink link, String displayName, Instant createdAt) {
        PersonEntity person = persons.save(new PersonEntity(UUID.randomUUID(), displayName, createdAt));
        IdentityLinkEntity stored = new IdentityLinkEntity(UUID.randomUUID(), person, link.issuer(), link.subject());
        links.saveAndFlush(stored);
        return toPerson(person);
    }

    private static Person toPerson(PersonEntity entity) {
        return new Person(new PersonId(entity.getId()), entity.getDisplayName(), entity.getCreatedAt());
    }
}
