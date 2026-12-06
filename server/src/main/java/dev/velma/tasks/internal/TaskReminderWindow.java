package dev.velma.tasks.internal;

import java.time.Instant;

/** The half-open generation window of one reminder run. */
record TaskReminderWindow(Instant from, Instant to) {}
