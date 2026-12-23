package dev.velma.payments.web;

import dev.velma.payments.PaymentService;
import dev.velma.payments.PaymentServiceView;
import dev.velma.payments.ServiceType;
import dev.velma.payments.SettleMode;
import dev.velma.payments.domain.ServiceState;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** One row of the service list: what the list shows without opening the service. */
record PaymentServiceItemResponse(
        @Schema(description = "The service id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(description = "SUBSCRIPTION or BILL", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        ServiceType type,

        @Schema(description = "The title", requiredMode = Schema.RequiredMode.REQUIRED)
        String title,

        @Schema(
                description = "ACTIVE through the end date, ENDED after it; computed on the day of the request",
                requiredMode = Schema.RequiredMode.REQUIRED,
                enumAsRef = true)
        ServiceState state,

        @Schema(description = "The tags of the service", requiredMode = Schema.RequiredMode.REQUIRED)
        List<ServiceTagBody> tags,

        @Schema(description = "The current rhythm", requiredMode = Schema.RequiredMode.REQUIRED)
        ServiceScheduleBody schedule,

        @Schema(
                description = "The first period date from today on, computed from the rhythm without writing; null"
                        + " for a rhythm without due dates and once the end is passed")
        @Nullable
        LocalDate nextDueDate,

        @Schema(description = "The last day periods are generated for") @Nullable
        LocalDate endDate,

        @Schema(description = "MANUAL or AUTO", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        SettleMode settleMode,

        @Schema(description = "The default amount of one period; null when unknown", example = "186.40") @Nullable
        BigDecimal defaultAmount,

        @Schema(description = "The currency of the default amount", example = "PLN") @Nullable
        String currency,

        @Schema(description = "The default payment method; null when there is none") @Nullable
        ServiceMethodBody method) {

    static PaymentServiceItemResponse from(PaymentServiceView view) {
        PaymentService service = view.service();
        var tags = Bodies.list(view.tags(), ServiceTagBody::from);
        var schedule = ServiceScheduleBody.from(service.schedule());
        var method = Bodies.nullable(view.method(), ServiceMethodBody::from);

        return new PaymentServiceItemResponse(
                service.id(),
                service.type(),
                service.title(),
                view.state(),
                tags,
                schedule,
                view.nextDueDate(),
                service.endDate(),
                service.settleMode(),
                service.defaultAmount(),
                service.currency(),
                method);
    }
}
