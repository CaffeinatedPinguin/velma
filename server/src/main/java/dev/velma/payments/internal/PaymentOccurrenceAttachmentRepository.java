package dev.velma.payments.internal;

import dev.velma.payments.domain.OccurrenceStatus;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface PaymentOccurrenceAttachmentRepository extends JpaRepository<PaymentOccurrenceAttachmentEntity, UUID> {

    Optional<PaymentOccurrenceAttachmentEntity> findByOccurrenceIdAndFileIdAndPersonId(
            UUID occurrenceId, UUID fileId, UUID personId);

    @Query("select a.fileId from PaymentOccurrenceAttachmentEntity a"
            + " where a.occurrenceId = :occurrenceId and a.personId = :personId order by a.createdAt asc, a.id asc")
    List<UUID> findFileIds(@Param("occurrenceId") UUID occurrenceId, @Param("personId") UUID personId);

    /** The files of every occurrence of a service, for the removal of the service. */
    @Query("select a.fileId from PaymentOccurrenceAttachmentEntity a where a.occurrenceId in"
            + " (select o.id from PaymentOccurrenceEntity o where o.serviceId = :serviceId)")
    List<UUID> findFileIdsOfService(@Param("serviceId") UUID serviceId);

    /** The files of the scheduled occurrences of a service that a renewal removes. */
    @Query("select a.fileId from PaymentOccurrenceAttachmentEntity a where a.occurrenceId in"
            + " (select o.id from PaymentOccurrenceEntity o where o.serviceId = :serviceId"
            + " and o.origin = dev.velma.payments.OccurrenceOrigin.SCHEDULE and o.expectedDate >= :from"
            + " and o.status in :states)")
    List<UUID> findFileIdsOfScheduledFrom(
            @Param("serviceId") UUID serviceId,
            @Param("from") LocalDate from,
            @Param("states") Collection<OccurrenceStatus> states);

    @Query("select a.fileId from PaymentOccurrenceAttachmentEntity a where a.occurrenceId = :occurrenceId")
    List<UUID> findFileIdsOfOccurrence(@Param("occurrenceId") UUID occurrenceId);
}
