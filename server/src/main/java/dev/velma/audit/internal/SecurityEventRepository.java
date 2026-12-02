package dev.velma.audit.internal;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface SecurityEventRepository extends JpaRepository<SecurityEventEntity, UUID> {}
