package dev.velma.notifications.internal;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface NotificationSettingRepository extends JpaRepository<NotificationSettingEntity, UUID> {

    Optional<NotificationSettingEntity> findByPersonId(UUID personId);

    boolean existsByPersonId(UUID personId);

    long deleteByPersonId(UUID personId);
}
