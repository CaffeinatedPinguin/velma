package dev.velma.payments.web;

import dev.velma.payments.PaymentMethodType;
import dev.velma.payments.ServiceMethod;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The default method of a service with what a row shows: its name and, for a card, the last four digits. */
record ServiceMethodBody(
        @Schema(description = "The method id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(description = "The method name", requiredMode = Schema.RequiredMode.REQUIRED)
        String name,

        @Schema(description = "The kind of the method", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        PaymentMethodType type,

        @Schema(description = "The last four digits of a card; null otherwise") @Nullable
        String lastFour,

        @Schema(description = "Whether the method left every choice", requiredMode = Schema.RequiredMode.REQUIRED)
        boolean retired) {

    static ServiceMethodBody from(ServiceMethod method) {
        return new ServiceMethodBody(method.id(), method.name(), method.type(), method.lastFour(), method.retired());
    }
}
