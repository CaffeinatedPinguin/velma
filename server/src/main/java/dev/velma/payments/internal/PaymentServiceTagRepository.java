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

    /** The number of services per tag of one person in one query, whatever the number of tag ids. */
    @Query("select new dev.velma.payments.internal.TagUsageCount(assignment.tagId, count(assignment))"
            + " from PaymentServiceTagEntity assignment"
            + " where assignment.personId = :personId and assignment.tagId in :tagIds"
            + " group by assignment.tagId")
    List<TagUsageCount> usageCounts(@Param("personId") UUID personId, @Param("tagIds") Collection<UUID> tagIds);
}
