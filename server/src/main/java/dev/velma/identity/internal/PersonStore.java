package dev.velma.identity.internal;

import dev.velma.identity.IdentityLink;
import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.identity.PersonRole;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** The persistence steps of the identity module; each call is its own transaction. */
@Component
@RequiredArgsConstructor
public class PersonStore {

    private final PersonRepository persons;

    private final IdentityLinkRepository links;

    private final PersonRoleRepository roles;

    @Transactional(readOnly = true)
    public Optional<Person> findByLink(IdentityLink link) {
        return links.findByIssuerAndSubject(link.issuer(), link.subject()).map(stored -> toPerson(stored.getPerson()));
    }

    @Transactional(readOnly = true)
    public Optional<Person> find(PersonId id) {
        return persons.findById(id.value()).map(PersonStore::toPerson);
    }

    /**
     * Locks the person row until the caller's transaction ends. The caller must own that
     * transaction; every authenticated request has its person row, so a missing row is an error.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void lock(PersonId id) {
        if (persons.findByIdForUpdate(id.value()).isEmpty()) {
            throw new IllegalStateException("No person " + id.value() + " to lock.");
        }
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
    public Person create(IdentityLink link, String displayName, @Nullable String language) {
        PersonEntity person = persons.save(new PersonEntity(UUID.randomUUID(), displayName, language));
        PersonRoleEntity userRole = new PersonRoleEntity(UUID.randomUUID(), person.getId(), PersonRole.USER.name());
        roles.save(userRole);
        IdentityLinkEntity stored = new IdentityLinkEntity(UUID.randomUUID(), person, link.issuer(), link.subject());
        links.saveAndFlush(stored);

        return toPerson(person);
    }

    @Transactional(readOnly = true)
    public Set<PersonRole> roles(PersonId id) {
        return roles.findAllByPersonId(id.value()).stream()
                .map(PersonRoleEntity::getRole)
                .map(PersonRole::valueOf)
                .collect(Collectors.toUnmodifiableSet());
    }

    static Person toPerson(PersonEntity entity) {
        return new Person(new PersonId(entity.getId()), entity.getDisplayName(), entity.getCreatedAt());
    }
}
