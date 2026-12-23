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

/** One file attached to an occurrence; the composite foreign keys keep owner, occurrence and file together. */
@Getter
@Entity
@Table(name = "payment_occurrence_attachment")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PaymentOccurrenceAttachmentEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "occurrence_id", nullable = false)
    private UUID occurrenceId;

    @Column(name = "file_id", nullable = false)
    private UUID fileId;

    PaymentOccurrenceAttachmentEntity(PersonId owner, UUID occurrenceId, UUID fileId) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.occurrenceId = occurrenceId;
        this.fileId = fileId;
    }
}
