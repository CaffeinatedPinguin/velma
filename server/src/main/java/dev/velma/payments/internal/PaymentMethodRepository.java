package dev.velma.payments.internal;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

interface PaymentMethodRepository extends JpaRepository<PaymentMethodEntity, UUID> {

    Page<PaymentMethodEntity> findAllByPersonIdAndRetired(UUID personId, boolean retired, Pageable pageable);

    Optional<PaymentMethodEntity> findByIdAndPersonId(UUID id, UUID personId);
}
