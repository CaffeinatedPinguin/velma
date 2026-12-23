package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentFilter;
import dev.velma.payments.SettleMode;
import java.util.List;
import java.util.UUID;

/**
 * The filter of a dashboard read as the queries bind it. Parameters of a query cannot be null here, so a
 * missing method or mode is a flag plus a placeholder value, and an empty tag list holds one placeholder id.
 *
 * @param tagCount how many distinct tags a payment must carry
 */
public record OccurrenceFilter(
        UUID personId,
        int tagCount,
        List<UUID> tagIds,
        boolean hasMethod,
        UUID methodId,
        boolean hasMode,
        SettleMode mode) {

    private static final UUID NONE = new UUID(0, 0);

    /** The query form of the public filter. */
    public static OccurrenceFilter of(PersonId person, PaymentFilter filter) {
        List<UUID> tags = filter.tagIds().stream().distinct().toList();
        List<UUID> tagIds = tags.isEmpty() ? List.of(NONE) : tags;
        UUID method = filter.methodId();
        SettleMode settleMode = filter.settleMode();

        return new OccurrenceFilter(
                person.value(),
                tags.size(),
                tagIds,
                method != null,
                method == null ? NONE : method,
                settleMode != null,
                settleMode == null ? SettleMode.MANUAL : settleMode);
    }
}
