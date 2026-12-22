package dev.velma.payments.domain;

import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/** What an occurrence of a service carries when it is created. */
public enum ScheduleVariant {
    /** The occurrence has a due date (the period date) and the default amount, and starts as {@code EXPECTED}. */
    FIXED_DAY(true, OccurrenceStatus.EXPECTED),
    /** The occurrence has no due date and no amount, and starts as {@code AWAITING_INVOICE}. */
    UNTIL_INVOICE(false, OccurrenceStatus.AWAITING_INVOICE);

    private final boolean hasDueDate;

    private final OccurrenceStatus initialStatus;

    ScheduleVariant(boolean hasDueDate, OccurrenceStatus initialStatus) {
        this.hasDueDate = hasDueDate;
        this.initialStatus = initialStatus;
    }

    /** Whether an occurrence of this variant is created with a due date, and with the default amount. */
    public boolean hasDueDate() {
        return hasDueDate;
    }

    /** The state of a freshly materialized occurrence. */
    public OccurrenceStatus initialStatus() {
        return initialStatus;
    }

    /** The due date of the occurrence of {@code period}: the period itself, or none. */
    public @Nullable LocalDate dueDate(LocalDate period) {
        return hasDueDate ? period : null;
    }
}
