package dev.velma.payments.internal;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface PaymentOccurrenceTagRepository extends JpaRepository<PaymentOccurrenceTagEntity, UUID> {

    List<PaymentOccurrenceTagEntity> findAllByOccurrenceIdAndPersonId(UUID occurrenceId, UUID personId);

    List<PaymentOccurrenceTagEntity> findAllByOccurrenceIdInAndPersonId(Collection<UUID> occurrenceIds, UUID personId);
}
