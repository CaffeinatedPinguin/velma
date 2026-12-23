package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.OccurrenceDraft;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentOccurrence;
import dev.velma.tags.TagService;
import dev.velma.web.ApiException;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Adds one-off and additional payments; the method, when given, is locked before the row is written. */
@Component
@RequiredArgsConstructor
class OccurrenceCreation {

    private static final String CURRENCY_POINTER = "/currency";

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentOccurrenceTagRepository occurrenceTags;

    private final PaymentServiceRepository services;

    private final TagService tags;

    private final OccurrenceMethods methods;

    /** Adds a one-off payment with its tags; the method, when given, is locked before the row is written. */
    @Transactional
    PaymentOccurrence createOneOff(PersonId owner, OccurrenceDraft draft, List<UUID> tagIds) {
        tags.requireOwned(owner, tagIds);
        methods.requireChoosable(owner, draft.methodId());
        OccurrenceFields fields = fieldsOf(draft, null);
        PaymentOccurrenceEntity created = occurrences.saveAndFlush(PaymentOccurrenceEntity.oneOff(owner, fields));
        List<PaymentOccurrenceTagEntity> links = tagIds.stream()
                .distinct()
                .map(tagId -> new PaymentOccurrenceTagEntity(owner, created.getId(), tagId))
                .toList();
        occurrenceTags.saveAll(links);
        return PaymentServiceMapper.toOccurrence(created);
    }

    /** Adds a payment outside the rhythm of a service; it shows the tags of the service. */
    @Transactional
    PaymentOccurrence createAdditional(PersonId owner, UUID serviceId, OccurrenceDraft draft) {
        methods.requireChoosable(owner, draft.methodId());
        PaymentServiceEntity service = services.findLockedByIdAndPersonId(serviceId, owner.value())
                .orElseThrow(PaymentError.PAYMENT_SERVICE_NOT_FOUND::exception);
        OccurrenceFields fields = fieldsOf(draft, service.getCurrency());
        PaymentOccurrenceEntity created =
                occurrences.saveAndFlush(PaymentOccurrenceEntity.additional(owner, serviceId, fields));
        return PaymentServiceMapper.toOccurrence(created);
    }

    private OccurrenceFields fieldsOf(OccurrenceDraft draft, @Nullable String serviceCurrency) {
        String currency = draft.currency() != null ? draft.currency() : serviceCurrency;
        BigDecimal amount = OccurrenceFields.normalized(draft.amount());
        if (amount != null && currency == null) {
            throw ApiException.atField(PaymentError.OCCURRENCE_CURRENCY_REQUIRED, CURRENCY_POINTER);
        }
        return new OccurrenceFields(draft.title(), amount, currency, draft.dueDate(), draft.methodId(), draft.note());
    }
}
