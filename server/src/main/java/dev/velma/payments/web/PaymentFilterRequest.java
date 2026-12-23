package dev.velma.payments.web;

import dev.velma.payments.PaymentFilter;
import dev.velma.payments.SettleMode;
import io.swagger.v3.oas.annotations.Parameter;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springdoc.core.annotations.ParameterObject;

/** The optional filters of the month view and the statistics as query parameters; every one is combined with AND. */
@ParameterObject
record PaymentFilterRequest(
        @Parameter(description = "Tags a payment must all carry; repeat the parameter") @Nullable
        List<UUID> tagId,

        @Parameter(description = "The method of the payment") @Nullable
        UUID methodId,

        @Parameter(description = "How the service settles") @Nullable
        SettleMode settleMode) {

    PaymentFilter toFilter() {
        List<UUID> tags = tagId == null ? List.of() : tagId;
        return new PaymentFilter(tags, methodId, settleMode);
    }
}
