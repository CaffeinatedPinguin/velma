package dev.velma.payments.internal;

import jakarta.persistence.LockModeType;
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

interface PaymentMethodRepository extends JpaRepository<PaymentMethodEntity, UUID> {

    Page<PaymentMethodEntity> findAllByPersonIdAndRetired(UUID personId, boolean retired, Pageable pageable);

    Optional<PaymentMethodEntity> findByIdAndPersonId(UUID id, UUID personId);

    /** The methods of the person for a set of ids, read with one query. */
    List<PaymentMethodEntity> findAllByIdInAndPersonId(Collection<UUID> ids, UUID personId);

    /**
     * The method with its row locked until the transaction ends. A write that depends on the method
     * (a service default, a change of kind, a deletion) takes this lock first and the service lock
     * after it (ADR 0003).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from PaymentMethodEntity m where m.id = :id and m.personId = :personId")
    Optional<PaymentMethodEntity> findLockedByIdAndPersonId(@Param("id") UUID id, @Param("personId") UUID personId);

    List<PaymentMethodEntity> findAllByPersonId(UUID personId);

    /** The cards of the person that can carry an expiry reminder: not retired, not single-use, with an expiry. */
    @Query("select m.id from PaymentMethodEntity m where m.personId = :personId"
            + " and m.type = dev.velma.payments.PaymentMethodType.CARD and m.retired = false"
            + " and m.singleUse = false and m.expiryYear is not null order by m.id")
    List<UUID> findReminderCardIds(@Param("personId") UUID personId);

    /** Up to a page of the owners of methods after the given owner, in the order of the database. */
    @Query("select distinct m.personId from PaymentMethodEntity m where m.personId > :after order by m.personId")
    List<UUID> personIdsAfter(@Param("after") UUID after, Pageable limit);
}
