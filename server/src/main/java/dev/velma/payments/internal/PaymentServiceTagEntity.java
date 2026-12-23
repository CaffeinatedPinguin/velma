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
 * One tag assignment of a service. The row carries its own person so the composite foreign keys can
 * guarantee that only the owner's service and tag are paired; the database cascades the row when the
 * service or the tag is deleted.
 */
@Getter
@Entity
@Table(name = "payment_service_tag")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PaymentServiceTagEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "service_id", nullable = false)
    private UUID serviceId;

    @Column(name = "tag_id", nullable = false)
    private UUID tagId;

    PaymentServiceTagEntity(PersonId owner, UUID serviceId, UUID tagId) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.serviceId = serviceId;
        this.tagId = tagId;
    }
}
