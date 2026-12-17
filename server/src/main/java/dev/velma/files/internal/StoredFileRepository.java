package dev.velma.files.internal;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface StoredFileRepository extends JpaRepository<StoredFileEntity, UUID> {

    Optional<StoredFileEntity> findByIdAndPersonId(UUID id, UUID personId);

    List<StoredFileEntity> findAllByIdInAndPersonId(Collection<UUID> ids, UUID personId);
}
