package dev.velma.payments.internal;

import dev.velma.payments.domain.OccurrenceStatus;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * The occurrence rows. A scheduled or additional occurrence is read and written only after the lock
 * of its service row; the unique key {@code (service_id, expected_date)} is the last guard.
 */
interface PaymentOccurrenceRepository extends JpaRepository<PaymentOccurrenceEntity, UUID> {

    /** The periods the service already has an occurrence for. */
    @Query("select o.expectedDate from PaymentOccurrenceEntity o"
            + " where o.serviceId = :serviceId and o.expectedDate is not null")
    List<LocalDate> expectedDatesOf(@Param("serviceId") UUID serviceId);

    /** The history of a service, newest first; payments without any date come last. */
    @Query(
            value = "select o from PaymentOccurrenceEntity o where o.serviceId = :serviceId and o.personId = :personId"
                    + " order by coalesce(o.dueDate, o.expectedDate) desc nulls last, o.createdAt desc, o.id",
            countQuery = "select count(o) from PaymentOccurrenceEntity o"
                    + " where o.serviceId = :serviceId and o.personId = :personId")
    Page<PaymentOccurrenceEntity> findHistory(
            @Param("serviceId") UUID serviceId, @Param("personId") UUID personId, Pageable pageable);

    /** Whether the service has a scheduled occurrence on or after the date that is in none of the states. */
    @Query("select count(o) > 0 from PaymentOccurrenceEntity o where o.serviceId = :serviceId"
            + " and o.origin = dev.velma.payments.OccurrenceOrigin.SCHEDULE and o.expectedDate >= :from"
            + " and o.status not in :states")
    boolean existsScheduledFromOutside(
            @Param("serviceId") UUID serviceId,
            @Param("from") LocalDate from,
            @Param("states") Collection<OccurrenceStatus> states);

    /** Removes the scheduled occurrences of the service from the date on that are still in the given states. */
    @Modifying(flushAutomatically = true)
    @Query("delete from PaymentOccurrenceEntity o where o.serviceId = :serviceId"
            + " and o.origin = dev.velma.payments.OccurrenceOrigin.SCHEDULE and o.expectedDate >= :from"
            + " and o.status in :states")
    int deleteScheduledFrom(
            @Param("serviceId") UUID serviceId,
            @Param("from") LocalDate from,
            @Param("states") Collection<OccurrenceStatus> states);
}
