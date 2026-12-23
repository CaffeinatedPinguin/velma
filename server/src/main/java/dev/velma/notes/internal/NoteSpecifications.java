package dev.velma.notes.internal;

import dev.velma.notes.NoteFilter;
import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.data.jpa.domain.Specification;

/** The predicates of the note list; every present filter is combined with AND under the owner. */
final class NoteSpecifications {

    private NoteSpecifications() {}

    static Specification<NoteEntity> readable() {
        return (root, query, builder) -> builder.isNull(root.get("cipherText"));
    }

    static Specification<NoteEntity> matching(UUID personId, NoteFilter filter) {
        Specification<NoteEntity> owner = ownedBy(personId);
        Specification<NoteEntity> archive = archived(filter.archived());
        Specification<NoteEntity> pin = pinned(filter.pinned());
        Specification<NoteEntity> changedAfter = updatedAfter(filter.updatedAfter());
        Specification<NoteEntity> list = listOf(filter);

        return owner.and(archive).and(pin).and(changedAfter).and(list);
    }

    private static Specification<NoteEntity> listOf(NoteFilter filter) {
        UUID listId = filter.listId();
        if (listId != null) {
            return (root, query, builder) -> builder.equal(root.get("listId"), listId);
        }

        return inboxOf(filter);
    }

    private static Specification<NoteEntity> inboxOf(NoteFilter filter) {
        return Boolean.TRUE.equals(filter.inbox())
                ? (root, query, builder) -> builder.isNull(root.get("listId"))
                : (root, query, builder) -> builder.conjunction();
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
