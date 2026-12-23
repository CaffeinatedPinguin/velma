package dev.velma.payments;

import dev.velma.payments.domain.ServiceState;
import dev.velma.tags.Tag;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * A service with everything a screen shows next to it, read with a constant number of queries.
 *
 * @param state active or ended on the day of the request, in the zone of the person
 * @param nextDueDate the first period date from today on, computed from the rhythm without writing
 *     anything; {@code null} for a rhythm without due dates or without a further period before the end
 * @param method the default method, or {@code null}
 * @param previous the service this one renews, or {@code null}
 * @param next the service that renews this one, or {@code null}
 */
public record PaymentServiceView(
        PaymentService service,
        ServiceState state,
        @Nullable LocalDate nextDueDate,
        @Nullable ServiceMethod method,
        List<Tag> tags,
        @Nullable ServiceLink previous,
        @Nullable ServiceLink next) {}
