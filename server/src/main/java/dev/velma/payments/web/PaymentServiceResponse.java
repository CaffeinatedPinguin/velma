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

/** One service with everything its details show, including the links of the renewal chain. */
record PaymentServiceResponse(
        @Schema(description = "The service id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(description = "SUBSCRIPTION or BILL", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        ServiceType type,

        @Schema(description = "The title", requiredMode = Schema.RequiredMode.REQUIRED)
        String title,

        @Schema(description = "The plain-text description") @Nullable
        String description,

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

        @Schema(
                description = "Information only: the provider renews the service by itself",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean autoRenew,

        @Schema(description = "The default amount of one period; null when unknown", example = "186.40") @Nullable
        BigDecimal defaultAmount,

        @Schema(description = "The currency of the default amount", example = "PLN") @Nullable
        String currency,

        @Schema(description = "The default payment method; null when there is none") @Nullable
        ServiceMethodBody method,

        @Schema(description = "The provider and transfer data", requiredMode = Schema.RequiredMode.REQUIRED)
        ProviderBody provider,

        @Schema(description = "The reminder overrides", requiredMode = Schema.RequiredMode.REQUIRED)
        ServiceRemindersBody reminders,

        @Schema(description = "The service this one renews; null when it renews none") @Nullable
        ServiceLinkBody previous,

        @Schema(description = "The service that renews this one; null when it was not renewed") @Nullable
        ServiceLinkBody next) {

    static PaymentServiceResponse from(PaymentServiceView view) {
        PaymentService service = view.service();
        var tags = Bodies.list(view.tags(), ServiceTagBody::from);
        var schedule = ServiceScheduleBody.from(service.schedule());
        var method = Bodies.nullable(view.method(), ServiceMethodBody::from);
        var provider = ProviderBody.from(service.provider());
        var reminders = ServiceRemindersBody.from(service.reminders());
        var previous = Bodies.nullable(view.previous(), ServiceLinkBody::from);
        var next = Bodies.nullable(view.next(), ServiceLinkBody::from);

        return new PaymentServiceResponse(
                service.id(),
                service.type(),
                service.title(),
                service.description(),
                view.state(),
                tags,
                schedule,
                view.nextDueDate(),
                service.endDate(),
                service.settleMode(),
                service.autoRenew(),
                service.defaultAmount(),
                service.currency(),
                method,
                provider,
                reminders,
                previous,
                next);
    }
}
