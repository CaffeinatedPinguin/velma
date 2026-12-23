package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.OccurrenceDetails;
import dev.velma.payments.PaymentError;
import dev.velma.payments.ProviderDetails;
import dev.velma.payments.ServiceLink;
import dev.velma.payments.ServiceMethod;
import dev.velma.payments.SettleMode;
import dev.velma.payments.domain.OccurrenceBucket;
import dev.velma.payments.domain.OccurrenceClassifier;
import dev.velma.payments.domain.OccurrenceFacts;
import dev.velma.tags.Tag;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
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

    private final OccurrenceLookups lookups;

    /** The details of the person's occurrence, or a not-found error; {@code today} is the day in the person's zone. */
    @Transactional(readOnly = true)
    public OccurrenceDetails of(PersonId owner, UUID id, LocalDate today) {
        PaymentOccurrenceEntity entity = occurrences
                .findByIdAndPersonId(id, owner.value())
                .orElseThrow(PaymentError.OCCURRENCE_NOT_FOUND::exception);
        UUID serviceId = entity.getServiceId();
        PaymentServiceEntity service = serviceId == null
                ? null
                : services.findByIdAndPersonId(serviceId, owner.value())
                        .orElseThrow(PaymentError.OCCURRENCE_NOT_FOUND::exception);
        return details(owner, entity, service, today);
    }

    private OccurrenceDetails details(
            PersonId owner, PaymentOccurrenceEntity entity, @Nullable PaymentServiceEntity service, LocalDate today) {
        OccurrenceFacts facts = MonthRows.factsOf(entity);
        UUID suggestedId = entity.getChosenMethodId();
        if (suggestedId == null && service != null) {
            suggestedId = service.getDefaultMethodId();
        }
        Map<UUID, ServiceMethod> methodsById = lookups.methodsOf(owner, suggestedId, entity.getSettledMethodId());
        List<Tag> tagList = lookups.tagsOf(owner, entity);
        ServiceParts parts = ServiceParts.of(service);
        String title = titleOf(entity, service);
        boolean overdue = OccurrenceClassifier.isOverdue(entity.getStatus(), entity.getDueDate(), today);
        OccurrenceBucket bucket = OccurrenceClassifier.bucket(facts, today);
        YearMonth month = OccurrenceClassifier.dashboardMonth(facts).orElse(null);
        ServiceMethod suggested = pick(methodsById, suggestedId);
        ServiceMethod chosen = pick(methodsById, entity.getChosenMethodId());
        ServiceMethod settled = pick(methodsById, entity.getSettledMethodId());
        return new OccurrenceDetails(
                PaymentServiceMapper.toOccurrence(entity),
                title,
                parts.link(),
                parts.mode(),
                parts.provider(),
                overdue,
                bucket,
                month,
                tagList,
                suggested,
                chosen,
                settled);
    }

    /** What an occurrence shows of its service; nothing for a one-off payment. */
    private record ServiceParts(
            @Nullable ServiceLink link,
            @Nullable SettleMode mode,
            @Nullable ProviderDetails provider) {

        static ServiceParts of(@Nullable PaymentServiceEntity service) {
            if (service == null) {
                return new ServiceParts(null, null, null);
            }
            var link = new ServiceLink(service.getId(), service.getTitle());
            return new ServiceParts(link, service.getSettleMode(), service.provider());
        }
    }

    private static String titleOf(PaymentOccurrenceEntity entity, @Nullable PaymentServiceEntity service) {
        if (entity.getTitle() != null) {
            return entity.getTitle();
        }
        return service == null ? "" : service.getTitle();
    }

    private static @Nullable ServiceMethod pick(Map<UUID, ServiceMethod> byId, @Nullable UUID id) {
        return id == null ? null : byId.get(id);
    }
}
