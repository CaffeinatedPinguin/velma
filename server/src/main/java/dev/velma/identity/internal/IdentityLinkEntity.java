package dev.velma.identity.internal;

import dev.velma.identity.IdentityLimits;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.NoArgsConstructor;

/** One external identity linked to a person; the issuer and subject pair is unique. */
@Entity
@Table(name = "person_identity")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class IdentityLinkEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "person_id", nullable = false)
    private PersonEntity person;

    @Column(name = "issuer", nullable = false, length = IdentityLimits.ISSUER_MAX_LENGTH)
    private String issuer;

    @Column(name = "subject", nullable = false, length = IdentityLimits.SUBJECT_MAX_LENGTH)
    private String subject;

    IdentityLinkEntity(UUID id, PersonEntity person, String issuer, String subject) {
        this.id = id;
        this.person = person;
        this.issuer = issuer;
        this.subject = subject;
    }

    PersonEntity getPerson() {
        return person;
    }
}
