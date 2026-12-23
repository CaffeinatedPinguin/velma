package dev.velma.payments.internal;

import java.time.LocalDate;

/**
 * Which services a page lists by their end date relative to {@code today}.
 *
 * @param active include the services that end today or later, or never
 * @param ended include the services that ended before today
 */
public record StateWindow(boolean active, boolean ended, LocalDate today) {}
