package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.persistence.BaseEntity;
import dev.velma.tasks.Recurrence;
import dev.velma.tasks.TaskDraft;
import dev.velma.tasks.TaskPriority;
import dev.velma.tasks.TaskSchedule;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.jspecify.annotations.Nullable;

/**
 * One task row. The schedule keeps local values and the IANA zone of the task; a task without a
 * schedule has no zone. The database refuses any other shape through its check constraint.
 */
@Getter
@Entity
@Table(name = "task")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class TaskEntity extends BaseEntity {

    static final int TITLE_COLUMN_LENGTH = 255;

    static final int PRIORITY_COLUMN_LENGTH = 10;

    static final int ZONE_COLUMN_LENGTH = 64;

    static final int RECURRENCE_COLUMN_LENGTH = 10;

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "title", nullable = false, length = TITLE_COLUMN_LENGTH)
    private String title;

    @Column(name = "description", length = TaskDraft.DESCRIPTION_MAX_LENGTH)
    private @Nullable String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "priority", nullable = false, length = PRIORITY_COLUMN_LENGTH)
    private TaskPriority priority;

    @Column(name = "priority_rank", nullable = false)
    private int priorityRank;

    @Column(name = "list_id")
    private @Nullable UUID listId;

    @Column(name = "kanban_column_id")
    private @Nullable UUID kanbanColumnId;

    @Column(name = "kanban_position")
    private @Nullable Integer kanbanPosition;

    @Column(name = "list_position", nullable = false)
    private int listPosition;

    /** The manual place among the tasks of one day view; null until the person orders that day. */
    @Column(name = "day_position")
    private @Nullable Integer dayPosition;

    @Column(name = "zone", length = ZONE_COLUMN_LENGTH)
    private @Nullable String zone;

    @Enumerated(EnumType.STRING)
    @Column(name = "recurrence", length = RECURRENCE_COLUMN_LENGTH)
    private @Nullable Recurrence recurrence;

    @Column(name = "start_date")
    private @Nullable LocalDate startDate;

    @Column(name = "end_date_exclusive")
    private @Nullable LocalDate endDateExclusive;

    @Column(name = "start_at")
    private @Nullable LocalDateTime startAt;

    @Column(name = "end_at")
    private @Nullable LocalDateTime endAt;

    @Column(name = "deadline_at")
    private @Nullable Instant deadlineAt;

    @Column(name = "completed_at")
    private @Nullable Instant completedAt;

    @Column(name = "archived_at")
    private @Nullable Instant archivedAt;

    @SuppressWarnings("NullAway.Init")
    TaskEntity(PersonId owner, TaskDraft draft, TaskSchedule schedule, int listPosition) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.listPosition = listPosition;
        apply(draft, schedule);
    }

    /** Whether the request changes the recurrence rule, which the service logs. */
    boolean recurrenceChanged(TaskDraft draft) {
        return recurrence != draft.recurrence();
    }

    /** Whether the request changes the stored series: the recurrence or the schedule shape and zone. */
    boolean seriesChanged(TaskSchedule previousSchedule, TaskDraft draft, TaskSchedule schedule) {
        return recurrenceChanged(draft) || !previousSchedule.equals(schedule);
    }

    /** Rejects a recurring request that the new schedule cannot carry, before any write. */
    void requireValidRecurrence(TaskDraft draft, TaskSchedule schedule) {
        Recurrence requested = draft.recurrence();
        if (requested != null) {
            requested.requireValidFor(schedule);
        }
    }

    /** Replaces every stored field of the task, including the whole schedule and the computed deadline. */
    void apply(TaskDraft draft, TaskSchedule schedule) {
        this.title = draft.title();
        this.description = draft.description();
        this.priority = draft.priority();
        this.priorityRank = draft.priority().rank();
        this.listId = draft.listId();
        this.recurrence = draft.recurrence();
        applySchedule(schedule);
    }

    /** Points the task at a kanban column; the caller places it in that column. */
    void assignColumn(UUID columnId) {
        this.kanbanColumnId = columnId;
    }

    /** Places the task at a 1-based position of its column. */
    void moveTo(int position) {
        this.kanbanPosition = position;
    }

    /** Places the task at a 1-based position of the open tasks of its list or the Inbox. */
    void moveToDayPosition(int position) {
        this.dayPosition = position;
    }

    void moveToListPosition(int position) {
        this.listPosition = position;
    }

    /** Drops the position but keeps the remembered column, so a reinstated task returns to it. */
    void clearPosition() {
        this.kanbanPosition = null;
    }

    /** Forgets the column and the position, so the task sits in "No column". */
    void clearCard() {
        this.kanbanColumnId = null;
        this.kanbanPosition = null;
    }

    /**
     * The deadline of the stored schedule, or null for a task without a schedule and for a repeating
     * task; it is derived from the schedule and its zone on every write.
     */
    private void applyDeadline(TaskSchedule schedule) {
        this.deadlineAt = recurrence == null ? schedule.deadline().orElse(null) : null;
    }

    /** Marks the task completed; returns whether the state actually changed. */
    boolean complete(Instant now) {
        if (completedAt != null) {
            return false;
        }

        completedAt = now;
        return true;
    }

    /** Clears the completion; returns whether the state actually changed. */
    boolean reopen() {
        if (completedAt == null) {
            return false;
        }

        completedAt = null;
        return true;
    }

    /** Marks the task archived without touching the completion; returns whether the state actually changed. */
    boolean archive(Instant now) {
        if (archivedAt != null) {
            return false;
        }

        archivedAt = now;
        return true;
    }

    /** Clears the archive flag without touching the completion; returns whether the state actually changed. */
    boolean restore() {
        if (archivedAt == null) {
            return false;
        }

        archivedAt = null;
        return true;
    }

    private void applySchedule(TaskSchedule schedule) {
        applyDeadline(schedule);
        this.zone =
                schedule instanceof TaskSchedule.None ? null : schedule.zone().getId();

        this.startDate = null;
        this.endDateExclusive = null;
        this.startAt = null;
        this.endAt = null;
        if (schedule instanceof TaskSchedule.AllDay allDay) {
            this.startDate = allDay.startDate();
            this.endDateExclusive = allDay.endDateExclusive();
        } else if (schedule instanceof TaskSchedule.Point point) {
            this.startAt = point.startAt();
        } else if (schedule instanceof TaskSchedule.Span span) {
            this.startAt = span.startAt();
            this.endAt = span.endAt();
        }
    }
}
