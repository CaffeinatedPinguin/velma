package dev.velma.payments.internal;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface PaymentServiceTagRepository extends JpaRepository<PaymentServiceTagEntity, UUID> {

    List<PaymentServiceTagEntity> findAllByServiceIdAndPersonId(UUID serviceId, UUID personId);

    /** The assignments of one page of services, so the tags cost one query per page (ADR 0003). */
    List<PaymentServiceTagEntity> findAllByServiceIdInAndPersonId(Collection<UUID> serviceIds, UUID personId);

    void deleteAllByServiceIdAndPersonId(UUID serviceId, UUID personId);

    /**
     * The number of payment records per tag of one person in one query, whatever the number of tag ids: the
     * services that carry the tag plus the one-off payments that carry it. Each row is a tag id and the count
     * of one of the two sources; the caller adds the rows of the same tag.
     */
    @Query("select a.tagId, count(a) from PaymentServiceTagEntity a"
            + " where a.personId = :personId and a.tagId in :tagIds group by a.tagId"
            + " union all"
            + " select b.tagId, count(b) from PaymentOccurrenceTagEntity b"
            + " where b.personId = :personId and b.tagId in :tagIds group by b.tagId")
    List<Object[]> usageCounts(@Param("personId") UUID personId, @Param("tagIds") Collection<UUID> tagIds);

    List<PaymentServiceTagEntity> findAllByPersonId(UUID personId);
}
