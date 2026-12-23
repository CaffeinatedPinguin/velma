package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * One tag assignment of a one-off payment; other occurrences show the tags of their service. The row
 * carries its own person so the composite foreign keys pair only the owner's occurrence and tag.
 */
@Getter
@Entity
@Table(name = "payment_occurrence_tag")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PaymentOccurrenceTagEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "occurrence_id", nullable = false)
    private UUID occurrenceId;

    @Column(name = "tag_id", nullable = false)
    private UUID tagId;

    PaymentOccurrenceTagEntity(PersonId owner, UUID occurrenceId, UUID tagId) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.occurrenceId = occurrenceId;
        this.tagId = tagId;
    }
}
