package dev.velma.tasks.internal;

import java.time.Instant;

/** The closed generation window {@code [from, to]} of one reminder run. */
record TaskReminderWindow(Instant from, Instant to) {}
