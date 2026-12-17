package dev.velma.tasks;

import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/** One task found by the search with the deadline day computed in the effective zone of the person. */
public record TaskSearchHit(Task task, @Nullable LocalDate dueDay) {}
