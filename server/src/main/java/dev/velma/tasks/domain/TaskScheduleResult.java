package dev.velma.tasks.domain;

import dev.velma.tasks.TaskSchedule;
import java.util.Objects;

/** The outcome of creating a schedule: either a valid schedule or the violation that rejected it. */
public sealed interface TaskScheduleResult permits TaskScheduleResult.Created, TaskScheduleResult.Rejected {

    record Created(TaskSchedule schedule) implements TaskScheduleResult {

        public Created {
            Objects.requireNonNull(schedule, "schedule");
        }
    }

    record Rejected(TaskScheduleViolation violation) implements TaskScheduleResult {

        public Rejected {
            Objects.requireNonNull(violation, "violation");
        }
    }
}
