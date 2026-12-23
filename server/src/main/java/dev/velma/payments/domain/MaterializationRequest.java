package dev.velma.payments.domain;

import java.time.LocalDate;
import java.util.Set;
import org.jspecify.annotations.Nullable;

/**
 * The input of {@link MaterializationPlanner}.
 *
 * @param rule the current rhythm of the service
 * @param endDate the last day periods are generated for (inclusive), or null for none
 * @param today today in the zone of the person
 * @param existingDates the {@code expected_date} values the service already has
 */
public record MaterializationRequest(
        ScheduleRule rule, @Nullable LocalDate endDate, LocalDate today, Set<LocalDate> existingDates) {}
