package dev.velma.notes.internal;

import dev.velma.notes.NoteFilter;
import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.data.jpa.domain.Specification;

/** The predicates of the note list; every present filter is combined with AND under the owner. */
final class NoteSpecifications {

    private NoteSpecifications() {}

    static Specification<NoteEntity> matching(UUID personId, NoteFilter filter) {
        Specification<NoteEntity> owner = ownedBy(personId);
        Specification<NoteEntity> archive = archived(filter.archived());
        Specification<NoteEntity> pin = pinned(filter.pinned());
        Specification<NoteEntity> changedAfter = updatedAfter(filter.updatedAfter());
        return owner.and(archive).and(pin).and(changedAfter);
    }

    private static Specification<NoteEntity> ownedBy(UUID personId) {
        return (root, query, builder) -> builder.equal(root.get("personId"), personId);
    }

    private static Specification<NoteEntity> archived(boolean archived) {
        return (root, query, builder) ->
                archived ? builder.isNotNull(root.get("archivedAt")) : builder.isNull(root.get("archivedAt"));
    }

    private static Specification<NoteEntity> pinned(@Nullable Boolean pinned) {
        if (pinned == null) {
            return (root, query, builder) -> builder.conjunction();
        }
        return (root, query, builder) -> builder.equal(root.get("pinned"), pinned);
    }

    private static Specification<NoteEntity> updatedAfter(@Nullable Instant moment) {
        if (moment == null) {
            return (root, query, builder) -> builder.conjunction();
        }
        return (root, query, builder) -> builder.greaterThan(root.get("updatedAt"), moment);
    }
}
