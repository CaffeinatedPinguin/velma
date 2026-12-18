package dev.velma.tags.internal;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface TagRepository extends JpaRepository<TagEntity, UUID> {

    Page<TagEntity> findAllByPersonId(UUID personId, Pageable pageable);

    Optional<TagEntity> findByIdAndPersonId(UUID id, UUID personId);

    List<TagEntity> findAllByPersonIdAndIdIn(UUID personId, Collection<UUID> ids);

    long countByPersonIdAndIdIn(UUID personId, Collection<UUID> ids);

    /** Tags whose lower-cased name contains the pattern, ordered by name and id. */
    @Query("""
            select tag from TagEntity tag
            where tag.personId = :personId
              and lower(tag.name) like lower(:pattern) escape '\\'
            order by lower(tag.name) asc, tag.id asc
            """)
    List<TagEntity> search(@Param("personId") UUID personId, @Param("pattern") String pattern, Pageable pageable);

    /** Ids of the person's tags whose normalized name is in the requested set. */
    @Query("""
            select tag.id from TagEntity tag
            where tag.personId = :personId and tag.normalizedName in :normalizedNames
            """)
    List<UUID> findIdsByPersonIdAndNormalizedNameIn(
            @Param("personId") UUID personId, @Param("normalizedNames") Collection<String> normalizedNames);
}
