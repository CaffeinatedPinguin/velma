package dev.velma.tasks.internal;

import dev.velma.tasks.TaskState;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.data.jpa.domain.Specification;

/** The predicates of the task list; every present filter is combined with AND under the owner. */
final class TaskSpecifications {

    private TaskSpecifications() {}

    static Specification<TaskEntity> matching(UUID personId, TaskListing listing, Instant now) {
        TaskState state = listing.state();
        LocalDate from = listing.dueFrom();
        LocalDate to = listing.dueTo();
        LocalDate completedFrom = listing.completedFrom();
        LocalDate completedTo = listing.completedTo();
        ZoneId zone = listing.zone();
        boolean overdue = listing.overdue();
        UUID tagId = listing.tagId();
        Specification<TaskEntity> specification = ownedBy(personId);
        specification = specification.and(listOf(listing));
        specification = specification.and(state(state));
        specification = specification.and(dueDay(from, to, zone));
        specification = specification.and(completedDay(completedFrom, completedTo, zone));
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

    /**
     * The deadline window compares the same day the task returns as {@code dueDay}: a whole-day
     * schedule by its calendar day without any zone conversion, a timed schedule by the day of its
     * deadline moment in the effective zone of the person. A task without a deadline, including a
     * repeating series, has no day and never matches.
     */
    private static Specification<TaskEntity> dueDay(@Nullable LocalDate from, @Nullable LocalDate to, ZoneId zone) {
        if (from == null && to == null) {
            return (root, query, builder) -> builder.conjunction();
        }

        Instant fromInstant = from == null ? null : from.atStartOfDay(zone).toInstant();
        Instant toInstant =
                to == null ? null : to.plusDays(1).atStartOfDay(zone).toInstant();

        return (root, query, builder) -> {
            Predicate hasDeadline = builder.isNotNull(root.get("deadlineAt"));
            Predicate wholeDay = wholeDay(root, builder, from, to);
            Predicate timed = timed(root, builder, fromInstant, toInstant);

            return builder.and(hasDeadline, builder.or(wholeDay, timed));
        };
    }

    private static Predicate wholeDay(
            Root<TaskEntity> root, CriteriaBuilder builder, @Nullable LocalDate from, @Nullable LocalDate to) {
        Predicate singleDay = builder.isNull(root.get("endDateExclusive"));
        if (from != null) {
            Predicate startsOnOrAfter = builder.greaterThanOrEqualTo(root.get("startDate"), from);
            singleDay = builder.and(singleDay, startsOnOrAfter);
        }

        if (to != null) {
            Predicate startsOnOrBefore = builder.lessThanOrEqualTo(root.get("startDate"), to);
            singleDay = builder.and(singleDay, startsOnOrBefore);
        }

        Predicate range = builder.isNotNull(root.get("endDateExclusive"));
        if (from != null) {
            Predicate endsAfter = builder.greaterThanOrEqualTo(root.get("endDateExclusive"), from.plusDays(1));
            range = builder.and(range, endsAfter);
        }

        if (to != null) {
            Predicate endsOnOrBefore = builder.lessThanOrEqualTo(root.get("endDateExclusive"), to.plusDays(1));
            range = builder.and(range, endsOnOrBefore);
        }

        Predicate hasStartDate = builder.isNotNull(root.get("startDate"));
        return builder.and(hasStartDate, builder.or(singleDay, range));
    }

    private static Predicate timed(
            Root<TaskEntity> root, CriteriaBuilder builder, @Nullable Instant from, @Nullable Instant to) {
        Predicate timedSchedule = builder.isNull(root.get("startDate"));
        if (from != null) {
            Predicate notBeforeFrom = builder.greaterThanOrEqualTo(root.get("deadlineAt"), from);
            timedSchedule = builder.and(timedSchedule, notBeforeFrom);
        }

        if (to != null) {
            Predicate beforeTo = builder.lessThan(root.get("deadlineAt"), to);
            timedSchedule = builder.and(timedSchedule, beforeTo);
        }

        return timedSchedule;
    }

    /**
     * The completion window compares the moment of completion with the days of the effective zone
     * of the person. A task without a completion moment never matches; the start day begins at its
     * midnight, the end day ends at the midnight after it, so a daylight saving change is handled by
     * the JDK zone rules.
     */
    private static Specification<TaskEntity> completedDay(
            @Nullable LocalDate from, @Nullable LocalDate to, ZoneId zone) {
        if (from == null && to == null) {
            return (root, query, builder) -> builder.conjunction();
        }

        Instant fromInstant = from == null ? null : from.atStartOfDay(zone).toInstant();
        Instant toInstant =
                to == null ? null : to.plusDays(1).atStartOfDay(zone).toInstant();

        return (root, query, builder) -> {
            Predicate hasCompleted = builder.isNotNull(root.get("completedAt"));
            Predicate startsOnOrAfter = fromInstant == null
                    ? builder.conjunction()
                    : builder.greaterThanOrEqualTo(root.get("completedAt"), fromInstant);

            Predicate beforeEnd =
                    toInstant == null ? builder.conjunction() : builder.lessThan(root.get("completedAt"), toInstant);

            return builder.and(hasCompleted, startsOnOrAfter, beforeEnd);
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
