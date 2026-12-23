package dev.velma.payments.internal;

import dev.velma.payments.domain.OccurrenceFacts;
import dev.velma.payments.domain.PaymentStatus;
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
            @Param("states") Collection<PaymentStatus> states);

    /** Removes the scheduled occurrences of the service from the date on that are still in the given states. */
    @Modifying(flushAutomatically = true)
    @Query("delete from PaymentOccurrenceEntity o where o.serviceId = :serviceId"
            + " and o.origin = dev.velma.payments.OccurrenceOrigin.SCHEDULE and o.expectedDate >= :from"
            + " and o.status in :states")
    int deleteScheduledFrom(
            @Param("serviceId") UUID serviceId,
            @Param("from") LocalDate from,
            @Param("states") Collection<PaymentStatus> states);

    /** The occurrence of the person with its row locked until the transaction ends ({@code SELECT ... FOR UPDATE}). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from PaymentOccurrenceEntity o where o.id = :id and o.personId = :personId")
    Optional<PaymentOccurrenceEntity> findLockedByIdAndPersonId(@Param("id") UUID id, @Param("personId") UUID personId);

    Optional<PaymentOccurrenceEntity> findByIdAndPersonId(UUID id, UUID personId);

    /**
     * The methods an occurrence depends on, read without a lock and without loading the entity, so the
     * locked read that follows sees the row itself. A writer takes the method lock first, so it must know
     * the method before it locks anything.
     */
    @Query("select new dev.velma.payments.internal.OccurrenceRoute(o.serviceId, o.chosenMethodId,"
            + " s.defaultMethodId, o.settledMethodId) from PaymentOccurrenceEntity o"
            + " left join PaymentServiceEntity s on s.id = o.serviceId"
            + " where o.id = :id and o.personId = :personId")
    Optional<OccurrenceRoute> routeOf(@Param("id") UUID id, @Param("personId") UUID personId);

    /** The due occurrences of the person in services that settle themselves, oldest first; the caller limits the page. */
    @Query("select o.id from PaymentOccurrenceEntity o join PaymentServiceEntity s on s.id = o.serviceId"
            + " where o.personId = :personId and s.settleMode = dev.velma.payments.SettleMode.AUTO"
            + " and o.status = dev.velma.payments.domain.PaymentStatus.EXPECTED and o.dueDate <= :today"
            + " order by o.dueDate, o.id")
    List<UUID> findAutoSettleCandidates(
            @Param("personId") UUID personId, @Param("today") LocalDate today, Pageable limit);

    /** Whether the method was chosen on an occurrence or used by a settlement: deleting it must retire it. */
    @Query("select count(o) > 0 from PaymentOccurrenceEntity o where o.personId = :personId"
            + " and (o.chosenMethodId = :methodId or o.settledMethodId = :methodId)")
    boolean existsByMethod(@Param("methodId") UUID methodId, @Param("personId") UUID personId);

    /** The settlement history of a set of methods in one query: how often and when each was used. */
    @Query("select new dev.velma.payments.internal.MethodSettlementUsage(o.settledMethodId, count(o), max(o.paidAt))"
            + " from PaymentOccurrenceEntity o where o.personId = :personId and o.settledMethodId in :methodIds"
            + " group by o.settledMethodId")
    List<MethodSettlementUsage> settlementUsage(
            @Param("personId") UUID personId, @Param("methodIds") Collection<UUID> methodIds);

    /** The scheduled and additional occurrences of a service, for the reminder planner. */
    List<PaymentOccurrenceEntity> findAllByServiceIdAndPersonId(UUID serviceId, UUID personId);

    /** The state of the stored scheduled occurrence of each period of a service. */
    @Query("select new dev.velma.payments.internal.PeriodStatus(o.expectedDate, o.status)"
            + " from PaymentOccurrenceEntity o where o.serviceId = :serviceId"
            + " and o.origin = dev.velma.payments.OccurrenceOrigin.SCHEDULE")
    List<PeriodStatus> periodStatuses(@Param("serviceId") UUID serviceId);

    /** The open one-off payments of the person that carry a due date or a reminder day. */
    @Query("select o.id from PaymentOccurrenceEntity o where o.personId = :personId and o.serviceId is null"
            + " and o.status in (dev.velma.payments.domain.PaymentStatus.EXPECTED,"
            + " dev.velma.payments.domain.PaymentStatus.AWAITING_INVOICE)"
            + " and (o.dueDate is not null or o.reminderAt is not null) order by o.id")
    List<UUID> findOpenOneOffIds(@Param("personId") UUID personId);

    /** The occurrences of a service that can own a pending reminder of their own: additional or with a reminder day. */
    @Query("select o from PaymentOccurrenceEntity o where o.serviceId = :serviceId"
            + " and (o.origin = dev.velma.payments.OccurrenceOrigin.ADDITIONAL or o.reminderAt is not null)")
    List<PaymentOccurrenceEntity> findReminderOwners(@Param("serviceId") UUID serviceId);

    /** The scheduled occurrences a renewal removes that have a reminder day. */
    @Query("select o.id from PaymentOccurrenceEntity o where o.serviceId = :serviceId"
            + " and o.origin = dev.velma.payments.OccurrenceOrigin.SCHEDULE and o.expectedDate >= :from"
            + " and o.status in :states and o.reminderAt is not null")
    List<UUID> findRemindedScheduledFrom(
            @Param("serviceId") UUID serviceId,
            @Param("from") LocalDate from,
            @Param("states") Collection<PaymentStatus> states);

    /** Up to a page of the owners of occurrences after the given owner, in the order of the database. */
    @Query("select distinct o.personId from PaymentOccurrenceEntity o where o.personId > :after order by o.personId")
    List<UUID> personIdsAfter(@Param("after") UUID after, Pageable limit);

    /**
     * The filters of the dashboard reads, as a JPQL fragment on the aliases {@code o} (occurrence) and
     * {@code s} (its service, outer joined). Tags are ANDed: a service row has the tags of its service, a
     * one-off payment its own. The method of a row is the one it was settled with when it is paid, otherwise the
     * chosen one, otherwise the default of the service. A one-off payment settles manually.
     */
    String FILTER = " and (:#{#f.tagCount} = 0 or (select count(distinct t.tagId) from PaymentServiceTagEntity t"
            + " where t.serviceId = o.serviceId and t.personId = :#{#f.personId} and t.tagId in :#{#f.tagIds})"
            + " + (select count(distinct x.tagId) from PaymentOccurrenceTagEntity x where x.occurrenceId = o.id"
            + " and x.personId = :#{#f.personId} and x.tagId in :#{#f.tagIds}) = :#{#f.tagCount})"
            + " and (:#{#f.hasMethod} = false or (case when o.status in"
            + " (dev.velma.payments.domain.PaymentStatus.PAID_MANUAL,"
            + " dev.velma.payments.domain.PaymentStatus.AUTO_SETTLED) then o.settledMethodId"
            + " else coalesce(o.chosenMethodId, s.defaultMethodId) end) = :#{#f.methodId})"
            + " and (:#{#f.hasMode} = false or coalesce(s.settleMode, dev.velma.payments.SettleMode.MANUAL)"
            + " = :#{#f.mode})";

    /** The occurrences whose dashboard month lies in the range (the month of the due date, else of the period). */
    @Query("select o from PaymentOccurrenceEntity o left join PaymentServiceEntity s on s.id = o.serviceId"
            + " where o.personId = :#{#f.personId} and coalesce(o.dueDate, o.expectedDate) between :from and :to"
            + FILTER)
    List<PaymentOccurrenceEntity> inMonths(
            @Param("f") OccurrenceFilter f, @Param("from") LocalDate from, @Param("to") LocalDate to);

    /**
     * The open occurrences (waiting for payment or an invoice) dated up to {@code upTo} and outside the range:
     * the debts carried from earlier months and everything that is owed today.
     */
    @Query("select o from PaymentOccurrenceEntity o left join PaymentServiceEntity s on s.id = o.serviceId"
            + " where o.personId = :#{#f.personId} and o.status in"
            + " (dev.velma.payments.domain.PaymentStatus.EXPECTED,"
            + " dev.velma.payments.domain.PaymentStatus.AWAITING_INVOICE)"
            + " and coalesce(o.dueDate, o.expectedDate) <= :upTo"
            + " and coalesce(o.dueDate, o.expectedDate) not between :from and :to"
            + FILTER)
    List<PaymentOccurrenceEntity> openOutside(
            @Param("f") OccurrenceFilter f,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to,
            @Param("upTo") LocalDate upTo);

    /** The facts of the occurrences in the given states whose dashboard month lies in the range; nothing else is read. */
    @Query("select new dev.velma.payments.domain.OccurrenceFacts(o.serviceId, o.status, o.amount, o.currency,"
            + " o.dueDate, o.expectedDate) from PaymentOccurrenceEntity o"
            + " left join PaymentServiceEntity s on s.id = o.serviceId"
            + " where o.personId = :#{#f.personId} and o.status in :states"
            + " and coalesce(o.dueDate, o.expectedDate) between :from and :to"
            + FILTER)
    List<OccurrenceFacts> factsInMonths(
            @Param("f") OccurrenceFilter f,
            @Param("states") Collection<PaymentStatus> states,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to);

    /** The periods of the services that already have an occurrence, wherever its due date was moved. */
    @Query("select new dev.velma.payments.internal.ServicePeriod(o.serviceId, o.expectedDate)"
            + " from PaymentOccurrenceEntity o where o.personId = :personId and o.expectedDate between :from and :to"
            + " and o.serviceId is not null")
    List<ServicePeriod> periodsBetween(
            @Param("personId") UUID personId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    /**
     * The open payments that belong to no month: no due date and no period (a one-off or additional payment
     * without a date). They are listed in the view of today's month and counted as waiting for an invoice.
     */
    @Query("select o from PaymentOccurrenceEntity o left join PaymentServiceEntity s on s.id = o.serviceId"
            + " where o.personId = :#{#f.personId} and o.status in"
            + " (dev.velma.payments.domain.PaymentStatus.EXPECTED,"
            + " dev.velma.payments.domain.PaymentStatus.AWAITING_INVOICE)"
            + " and o.dueDate is null and o.expectedDate is null"
            + FILTER
            + " order by o.createdAt, o.id")
    List<PaymentOccurrenceEntity> undatedOpen(@Param("f") OccurrenceFilter f);
}
