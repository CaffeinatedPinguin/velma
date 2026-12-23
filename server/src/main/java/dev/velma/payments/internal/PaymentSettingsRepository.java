package dev.velma.payments.internal;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface PaymentSettingsRepository extends JpaRepository<PaymentSettingsEntity, UUID> {

    Optional<PaymentSettingsEntity> findByPersonId(UUID personId);
}
