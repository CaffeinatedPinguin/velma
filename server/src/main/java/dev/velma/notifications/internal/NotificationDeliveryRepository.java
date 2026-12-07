package dev.velma.notifications.internal;

import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;

interface NotificationDeliveryRepository extends JpaRepository<NotificationDeliveryEntity, UUID> {

    String LOCK_TIMEOUT_HINT = "jakarta.persistence.lock.timeout";

    /** Hibernate's {@code Timeouts.SKIP_LOCKED_MILLI} value (ADR 0010). */
    String SKIP_LOCKED = "-2";

    boolean existsByPersonIdAndDeduplicationKey(UUID personId, String deduplicationKey);

    // postgres-only: PESSIMISTIC_WRITE with the SKIP_LOCKED hint becomes FOR UPDATE SKIP LOCKED.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = LOCK_TIMEOUT_HINT, value = SKIP_LOCKED))
    @Query("""
            select delivery from NotificationDeliveryEntity delivery
            where delivery.status = :status
              and delivery.fireAt <= :now
              and ((delivery.claimedAt is null and delivery.nextAttemptAt <= :now)
                   or delivery.claimedAt < :leaseCutoff)
            order by delivery.fireAt
            """)
    List<NotificationDeliveryEntity> claimDue(
            @Param("status") DeliveryStatus status,
            @Param("now") Instant now,
            @Param("leaseCutoff") Instant leaseCutoff,
            Pageable page);

    /**
     * Reads every parameter of the given deliveries in one statement, so a claim costs the same
     * number of queries for any batch size (ADR 0003).
     */
    @Query("""
            select new dev.velma.notifications.internal.DeliveryParameter(
                delivery.id, key(parameter), value(parameter))
            from NotificationDeliveryEntity delivery join delivery.parameters parameter
            where delivery.id in :ids
            """)
    List<DeliveryParameter> findParameters(@Param("ids") Collection<UUID> ids);

    /**
     * A derived delete whose {@code StartingWith} keyword escapes the {@code %}, {@code _} and the
     * escape character in the prefix, so it is always matched literally.
     */
    long deleteByPersonIdAndStatusAndDeduplicationKeyStartingWith(
            UUID personId, DeliveryStatus status, String deduplicationKey);

    /** The same literal-prefix delete, without a status filter. */
    long deleteByPersonIdAndDeduplicationKeyStartingWith(UUID personId, String deduplicationKey);

    @Modifying
    @Query("""
            update NotificationDeliveryEntity delivery
            set delivery.claimedAt = null
            where delivery.id in :ids and delivery.status = :status
            """)
    int releaseClaimed(@Param("ids") Collection<UUID> ids, @Param("status") DeliveryStatus status);

    @Modifying
    @Query("""
            delete from NotificationDeliveryEntity delivery
            where delivery.status in :statuses and delivery.fireAt < :cutoff
            """)
    int deleteTerminalBefore(@Param("statuses") Collection<DeliveryStatus> statuses, @Param("cutoff") Instant cutoff);
}
