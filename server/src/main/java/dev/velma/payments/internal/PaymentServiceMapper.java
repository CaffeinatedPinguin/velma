package dev.velma.payments.internal;

import dev.velma.payments.PaymentOccurrence;
import dev.velma.payments.PaymentService;
import java.util.List;
import java.util.UUID;

/** Maps the service and occurrence entities to the public records; an entity never leaves {@code internal}. */
final class PaymentServiceMapper {

    private PaymentServiceMapper() {}

    static PaymentService toService(PaymentServiceEntity entity, List<UUID> tagIds) {
        return new PaymentService(
                entity.getId(),
                entity.getType(),
                entity.getTitle(),
                entity.getDescription(),
                tagIds,
                entity.getDefaultMethodId(),
                entity.getDefaultAmount(),
                entity.getCurrency(),
                entity.getSettleMode(),
                entity.isAutoRenew(),
                entity.rule(),
                entity.getEndDate(),
                entity.getRenewedFromId(),
                entity.provider(),
                entity.reminders());
    }

    static PaymentOccurrence toOccurrence(PaymentOccurrenceEntity entity) {
        return new PaymentOccurrence(
                entity.getId(),
                entity.getServiceId(),
                entity.getOrigin(),
                entity.getStatus(),
                entity.getTitle(),
                entity.getAmount(),
                entity.getCurrency(),
                entity.getExpectedDate(),
                entity.getDueDate(),
                entity.getPaidAt(),
                entity.getChosenMethodId(),
                entity.getSettledMethodId(),
                entity.getNote(),
                entity.getReminderAt());
    }
}
