package dev.velma.payments;

import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The filters of the dashboard and the statistics, combined with AND. A payment passes the tags when it
 * carries all of them (a service payment has the tags of its service, a one-off payment its own). An id
 * the person does not own matches nothing, so the result is empty, as in the task list.
 *
 * @param methodId the method of the payment: the one it was settled with, else the chosen one, else the
 *     default of its service
 * @param settleMode how the service settles; a one-off payment counts as {@code MANUAL}
 */
public record PaymentFilter(List<UUID> tagIds, @Nullable UUID methodId, @Nullable SettleMode settleMode) {

    /** No filter. */
    public static final PaymentFilter NONE = new PaymentFilter(List.of(), null, null);
}
