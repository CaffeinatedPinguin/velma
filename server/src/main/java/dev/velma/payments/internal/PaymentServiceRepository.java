package dev.velma.payments.internal;

import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** The service rows; every writer reads the row through {@link #findLockedByIdAndPersonId}. */
interface PaymentServiceRepository extends JpaRepository<PaymentServiceEntity, UUID> {

    Optional<PaymentServiceEntity> findByIdAndPersonId(UUID id, UUID personId);

    /**
     * The service of the person with its row locked until the transaction ends ({@code SELECT ... FOR
     * UPDATE}). Materialization, schedule change, end, renewal, update and delete all read the service
     * this way and decide only on what they read here (ADR 0003).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from PaymentServiceEntity s where s.id = :id and s.personId = :personId")
    Optional<PaymentServiceEntity> findLockedByIdAndPersonId(@Param("id") UUID id, @Param("personId") UUID personId);

    boolean existsByDefaultMethodIdAndPersonId(UUID methodId, UUID personId);

    long countByDefaultMethodIdAndPersonId(UUID methodId, UUID personId);

    /** How many services have each of the methods as their default, in one query. */
    @Query("select new dev.velma.payments.internal.MethodDefaultCount(s.defaultMethodId, count(s))"
            + " from PaymentServiceEntity s where s.personId = :personId and s.defaultMethodId in :methodIds"
            + " group by s.defaultMethodId")
    List<MethodDefaultCount> defaultCounts(
            @Param("personId") UUID personId, @Param("methodIds") Collection<UUID> methodIds);

    boolean existsByRenewedFromIdAndPersonId(UUID renewedFromId, UUID personId);

    List<PaymentServiceEntity> findAllByRenewedFromIdInAndPersonId(Collection<UUID> renewedFromIds, UUID personId);

    List<PaymentServiceEntity> findAllByIdInAndPersonId(Collection<UUID> ids, UUID personId);

    /** The page of services filtered by the end date: active ones end today or later or never. */
    @Query("select s from PaymentServiceEntity s where s.personId = :personId"
            + " and (:active = true and (s.endDate is null or s.endDate >= :today)"
            + " or :ended = true and s.endDate < :today)")
    Page<PaymentServiceEntity> findPage(
            @Param("personId") UUID personId,
            @Param("active") boolean active,
            @Param("ended") boolean ended,
            @Param("today") LocalDate today,
            Pageable pageable);

    /**
     * Every service of the person with the number of its scheduled occurrences inside the range the
     * materializer fills (from the start of the rhythm to the last reachable period or the end date), in one
     * query. A service whose count is below the reached periods still misses a period.
     */
    @Query("select s, count(o.id) from PaymentServiceEntity s left join PaymentOccurrenceEntity o"
            + " on o.serviceId = s.id and o.origin = dev.velma.payments.OccurrenceOrigin.SCHEDULE"
            + " and o.expectedDate >= s.effectiveFrom"
            + " and (s.scheduleUnit in (dev.velma.payments.domain.ScheduleUnit.MONTHS,"
            + " dev.velma.payments.domain.ScheduleUnit.YEARS) and o.expectedDate <= :monthEnd"
            + " or s.scheduleUnit not in (dev.velma.payments.domain.ScheduleUnit.MONTHS,"
            + " dev.velma.payments.domain.ScheduleUnit.YEARS) and o.expectedDate <= :today)"
            + " and (s.endDate is null or o.expectedDate <= s.endDate)"
            + " where s.personId = :personId group by s")
    List<Object[]> withScheduledCounts(
            @Param("personId") UUID personId, @Param("today") LocalDate today, @Param("monthEnd") LocalDate monthEnd);

    List<PaymentServiceEntity> findAllByPersonId(UUID personId);

    @Query("select s.id from PaymentServiceEntity s where s.personId = :personId order by s.id")
    List<UUID> findIdsByPersonId(@Param("personId") UUID personId);

    /** Up to a page of the owners of services after the given owner, in the order of the database. */
    @Query("select distinct s.personId from PaymentServiceEntity s where s.personId > :after order by s.personId")
    List<UUID> personIdsAfter(@Param("after") UUID after, Pageable limit);
}
