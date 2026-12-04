package dev.velma.tags.internal;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

interface TagRepository extends JpaRepository<TagEntity, UUID> {

    Page<TagEntity> findAllByPersonId(UUID personId, Pageable pageable);

    Optional<TagEntity> findByIdAndPersonId(UUID id, UUID personId);

    List<TagEntity> findAllByPersonIdAndIdIn(UUID personId, Collection<UUID> ids);

    long countByPersonIdAndIdIn(UUID personId, Collection<UUID> ids);
}
