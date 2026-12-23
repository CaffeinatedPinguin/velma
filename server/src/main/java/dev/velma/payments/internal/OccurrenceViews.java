package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.OccurrenceDetails;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentOccurrence;
import dev.velma.payments.ServiceLink;
import dev.velma.payments.ServiceMethod;
import dev.velma.payments.domain.OccurrenceBucket;
import dev.velma.payments.domain.OccurrenceClassifier;
import dev.velma.payments.domain.OccurrenceFacts;
import dev.velma.tags.Tag;
import dev.velma.tags.TagService;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Builds the details of one occurrence next to everything its screen shows: the service and its provider
 * data, the tags, the suggested, chosen and settled methods, the bucket and the computed overdue flag. The
 * number of queries is constant: the occurrence, its service, its tag assignments, the tag catalog and the
 * methods.
 */
@Component
@RequiredArgsConstructor
public class OccurrenceViews {

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentServiceRepository services;

    private final PaymentServiceTagRepository serviceTags;

    private final PaymentOccurrenceTagRepository occurrenceTags;

    private final PaymentMethodRepository methods;

    private final TagService tags;

    /** The details of the person's occurrence, or a not-found error; {@code today} is the day in the person's zone. */
    @Transactional(readOnly = true)
    public OccurrenceDetails of(PersonId owner, UUID id, LocalDate today) {
        PaymentOccurrenceEntity entity = occurrences
                .findByIdAndPersonId(id, owner.value())
                .orElseThrow(PaymentError.OCCURRENCE_NOT_FOUND::exception);
        PaymentServiceEntity service = entity.getServiceId() == null
                ? null
                : services.findByIdAndPersonId(entity.getServiceId(), owner.value())
                        .orElseThrow(PaymentError.OCCURRENCE_NOT_FOUND::exception);
        PaymentOccurrence occurrence = PaymentServiceMapper.toOccurrence(entity);
        OccurrenceFacts facts = new OccurrenceFacts(
                entity.getServiceId(),
                entity.getStatus(),
                entity.getAmount(),
                entity.getCurrency(),
                entity.getDueDate(),
                entity.getExpectedDate());
        OccurrenceBucket bucket = OccurrenceClassifier.bucket(facts, today);
        YearMonth month = OccurrenceClassifier.dashboardMonth(facts).orElse(null);
        UUID suggestedId = entity.getChosenMethodId() != null
                ? entity.getChosenMethodId()
                : service == null ? null : service.getDefaultMethodId();
        Map<UUID, ServiceMethod> methodsById = methodsOf(owner, suggestedId, entity.getSettledMethodId());
        return new OccurrenceDetails(
                occurrence,
                entity.getTitle() != null ? entity.getTitle() : service == null ? "" : service.getTitle(),
                service == null ? null : new ServiceLink(service.getId(), service.getTitle()),
                service == null ? null : service.getSettleMode(),
                service == null ? null : service.provider(),
                OccurrenceClassifier.isOverdue(entity.getStatus(), entity.getDueDate(), today),
                bucket,
                month,
                tagsOf(owner, entity),
                lookup(methodsById, suggestedId),
                lookup(methodsById, entity.getChosenMethodId()),
                lookup(methodsById, entity.getSettledMethodId()));
    }

    private List<Tag> tagsOf(PersonId owner, PaymentOccurrenceEntity entity) {
        UUID serviceId = entity.getServiceId();
        List<UUID> ids = serviceId == null
                ? occurrenceTags.findAllByOccurrenceIdAndPersonId(entity.getId(), owner.value()).stream()
                        .map(PaymentOccurrenceTagEntity::getTagId)
                        .toList()
                : serviceTags.findAllByServiceIdAndPersonId(serviceId, owner.value()).stream()
                        .map(PaymentServiceTagEntity::getTagId)
                        .toList();
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<UUID, Tag> byId = new HashMap<>();
        for (Tag tag : tags.findAll(owner, ids)) {
            byId.put(tag.id(), tag);
        }
        return ids.stream().map(byId::get).filter(Objects::nonNull).toList();
    }

    private Map<UUID, ServiceMethod> methodsOf(PersonId owner, @Nullable UUID suggested, @Nullable UUID settled) {
        Set<UUID> ids = new HashSet<>();
        if (suggested != null) {
            ids.add(suggested);
        }
        if (settled != null) {
            ids.add(settled);
        }
        Map<UUID, ServiceMethod> byId = new HashMap<>();
        if (!ids.isEmpty()) {
            for (PaymentMethodEntity method : methods.findAllByIdInAndPersonId(ids, owner.value())) {
                byId.put(
                        method.getId(),
                        new ServiceMethod(
                                method.getId(),
                                method.getName(),
                                method.getType(),
                                method.getLastFour(),
                                method.isRetired()));
            }
        }
        return byId;
    }

    private static @Nullable ServiceMethod lookup(Map<UUID, ServiceMethod> byId, @Nullable UUID id) {
        return id == null ? null : byId.get(id);
    }
}
