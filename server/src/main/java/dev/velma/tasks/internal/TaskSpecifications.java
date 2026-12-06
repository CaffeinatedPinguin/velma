package dev.velma.tasks.internal;

import dev.velma.tasks.TaskState;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.data.jpa.domain.Specification;

/** The predicates of the task list; every present filter is combined with AND under the owner. */
final class TaskSpecifications {

    private TaskSpecifications() {}

    static Specification<TaskEntity> matching(UUID personId, TaskListing listing, Instant now) {
        TaskState state = listing.state();
        Instant from = listing.dueFrom();
        Instant to = listing.dueTo();
        boolean overdue = listing.overdue();
        UUID tagId = listing.tagId();
        Specification<TaskEntity> specification = ownedBy(personId);
        specification = specification.and(listOf(listing));
        specification = specification.and(state(state));
        specification = specification.and(deadline(from, to));
        specification = specification.and(overdue(overdue, now));
        specification = specification.and(tagged(personId, tagId));
        return specification;
    }

    private static Specification<TaskEntity> ownedBy(UUID personId) {
        return (root, query, builder) -> builder.equal(root.get("personId"), personId);
    }

    private static Specification<TaskEntity> listOf(TaskListing listing) {
        UUID listId = listing.listId();
        if (listId != null) {
            return (root, query, builder) -> builder.equal(root.get("listId"), listId);
        }
        return listing.inbox()
                ? (root, query, builder) -> builder.isNull(root.get("listId"))
                : (root, query, builder) -> builder.conjunction();
    }

    private static Specification<TaskEntity> state(TaskState state) {
        return switch (state) {
            case ALL -> (root, query, builder) -> builder.conjunction();
            case OPEN ->
                (root, query, builder) -> {
                    Predicate completed = builder.isNull(root.get("completedAt"));
                    Predicate archived = builder.isNull(root.get("archivedAt"));
                    return builder.and(completed, archived);
                };
            case COMPLETED ->
                (root, query, builder) -> {
                    Predicate completed = builder.isNotNull(root.get("completedAt"));
                    Predicate archived = builder.isNull(root.get("archivedAt"));
                    return builder.and(completed, archived);
                };
            case ARCHIVED -> (root, query, builder) -> builder.isNotNull(root.get("archivedAt"));
        };
    }

    private static Specification<TaskEntity> deadline(@Nullable Instant from, @Nullable Instant to) {
        return (root, query, builder) -> {
            Predicate afterStart =
                    from == null ? builder.conjunction() : builder.greaterThanOrEqualTo(root.get("deadlineAt"), from);
            Predicate beforeEnd = to == null ? builder.conjunction() : builder.lessThan(root.get("deadlineAt"), to);
            return builder.and(afterStart, beforeEnd);
        };
    }

    private static Specification<TaskEntity> overdue(boolean overdue, Instant now) {
        if (!overdue) {
            return (root, query, builder) -> builder.conjunction();
        }
        return (root, query, builder) -> {
            Predicate hasDeadline = builder.isNotNull(root.get("deadlineAt"));
            Predicate passed = builder.lessThanOrEqualTo(root.get("deadlineAt"), now);
            Predicate open = builder.isNull(root.get("completedAt"));
            Predicate notArchived = builder.isNull(root.get("archivedAt"));
            return builder.and(hasDeadline, passed, open, notArchived);
        };
    }

    private static Specification<TaskEntity> tagged(UUID personId, @Nullable UUID tagId) {
        if (tagId == null) {
            return (root, query, builder) -> builder.conjunction();
        }
        return (root, query, builder) -> {
            Subquery<UUID> tasksWithTag = query.subquery(UUID.class);
            Root<TaskTagEntity> assignment = tasksWithTag.from(TaskTagEntity.class);
            Predicate samePerson = builder.equal(assignment.get("personId"), personId);
            Predicate sameTag = builder.equal(assignment.get("tagId"), tagId);
            tasksWithTag.select(assignment.get("taskId")).where(samePerson, sameTag);
            return root.get("id").in(tasksWithTag);
        };
    }
}
