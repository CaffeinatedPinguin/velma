package dev.velma.tasks.domain;

import java.util.Objects;

/** A rejected schedule: the kind of the rule and the field that carries the error. */
public record TaskScheduleViolation(TaskScheduleViolationKind kind, String field) {

    public TaskScheduleViolation {
        Objects.requireNonNull(kind, "kind");
        Objects.requireNonNull(field, "field");
    }

    public static TaskScheduleViolation shape(String field) {
        return new TaskScheduleViolation(TaskScheduleViolationKind.SHAPE, field);
    }

    public static TaskScheduleViolation range(String field) {
        return new TaskScheduleViolation(TaskScheduleViolationKind.RANGE, field);
    }
}
