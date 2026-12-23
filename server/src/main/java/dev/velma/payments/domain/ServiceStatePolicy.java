package dev.velma.payments.domain;

import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/** The state of a service computed from its end date, and the rules of ending and renewing it. */
public final class ServiceStatePolicy {

    private ServiceStatePolicy() {}

    /**
     * {@code ENDED} when the end date is before today, otherwise {@code ACTIVE}: a service stays
     * active through its end date, and a service without an end date is active.
     */
    public static ServiceState state(@Nullable LocalDate endDate, LocalDate today) {
        return endDate != null && endDate.isBefore(today) ? ServiceState.ENDED : ServiceState.ACTIVE;
    }

    /** Cancelling the renewal needs the date the access ends; without it the request is a 400. */
    public static boolean canCancelRenewal(@Nullable LocalDate endOfAccess) {
        return endOfAccess != null;
    }

    /**
     * The end date of the old service when it is renewed: the anchor of the new service. The old
     * service stays active through that day, but a period dated exactly on that day belongs to the
     * renewal only ({@link #generationEnd}).
     */
    public static LocalDate renewalCut(LocalDate newAnchor) {
        return newAnchor;
    }

    /**
     * The last day periods are generated for: the end date, or the day before it for a service that
     * has a renewal, because the period dated on the cut belongs to the renewal. {@code null} for a
     * service without an end date.
     */
    public static @Nullable LocalDate generationEnd(@Nullable LocalDate endDate, boolean renewed) {
        return endDate != null && renewed ? endDate.minusDays(1) : endDate;
    }
}
