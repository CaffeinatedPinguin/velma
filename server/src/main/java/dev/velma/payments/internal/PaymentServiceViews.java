package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentService;
import dev.velma.payments.PaymentServiceView;
import dev.velma.payments.ServiceLink;
import dev.velma.payments.ServiceMethod;
import dev.velma.payments.domain.PaymentScheduleCalculator;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.payments.domain.ServiceState;
import dev.velma.payments.domain.ServiceStatePolicy;
import dev.velma.tags.Tag;
import dev.velma.tags.TagService;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Builds the views of a list of services next to everything a screen shows with them (default method,
 * tags, neighbours in the renewal chain, next due date). The number of queries does not depend on the
 * number of services: one per kind of related data. Nothing is written; the next due date comes from
 * the rhythm.
 */
@Component
@RequiredArgsConstructor
public class PaymentServiceViews {

    private final PaymentServiceRepository services;

    private final PaymentMethodRepository methods;

    private final TagService tags;

    /** The views in the order of the given services; {@code today} is today in the zone of the person. */
    @Transactional(readOnly = true)
    public List<PaymentServiceView> of(PersonId owner, List<PaymentService> list, LocalDate today) {
        if (list.isEmpty()) {
            return List.of();
        }

        Map<UUID, PaymentServiceEntity> successors = successorsOf(owner, list);
        Map<UUID, PaymentServiceEntity> predecessors = predecessorsOf(owner, list);
        Map<UUID, ServiceMethod> methodsById = methodsOf(owner, list);
        Map<UUID, Tag> tagsById = tagsOf(owner, list);
        var lookups = new Lookups(successors, predecessors, methodsById, tagsById);

        return list.stream().map(service -> viewOf(service, today, lookups)).toList();
    }

    /** What the views of one list share: the neighbours in the renewal chain, the methods and the tags. */
    @Getter(AccessLevel.PACKAGE)
    @RequiredArgsConstructor
    private static final class Lookups {

        private final Map<UUID, PaymentServiceEntity> successors;

        private final Map<UUID, PaymentServiceEntity> predecessors;

        private final Map<UUID, ServiceMethod> methodsById;

        private final Map<UUID, Tag> tagsById;
    }

    private static PaymentServiceView viewOf(PaymentService service, LocalDate today, Lookups lookups) {
        Map<UUID, PaymentServiceEntity> successors = lookups.getSuccessors();
        Map<UUID, PaymentServiceEntity> predecessors = lookups.getPredecessors();
        Map<UUID, ServiceMethod> methodsById = lookups.getMethodsById();
        Map<UUID, Tag> tagsById = lookups.getTagsById();
        PaymentServiceEntity successor = successors.get(service.id());
        UUID previousId = service.renewedFromId();
        PaymentServiceEntity predecessor = previousId == null ? null : predecessors.get(previousId);
        UUID methodId = service.defaultMethodId();
        List<Tag> serviceTags = service.tagIds().stream()
                .map(tagsById::get)
                .filter(Objects::nonNull)
                .toList();

        ServiceState state = ServiceStatePolicy.state(service.endDate(), today);
        return new PaymentServiceView(
                service,
                state,
                nextDueDate(service, successor != null, today),
                methodId == null ? null : methodsById.get(methodId),
                serviceTags,
                link(predecessor),
                link(successor));
    }

    /**
     * The first period date from today on that this service still generates; none for a rhythm without
     * due dates and none once the end is passed.
     */
    private static @Nullable LocalDate nextDueDate(PaymentService service, boolean renewed, LocalDate today) {
        ScheduleRule rule = service.schedule();
        if (!rule.variant().hasDueDate()) {
            return null;
        }

        LocalDate from = rule.effectiveFrom().isAfter(today) ? rule.effectiveFrom() : today;
        LocalDate next = PaymentScheduleCalculator.firstPeriodOnOrAfter(rule, from);
        LocalDate end = ServiceStatePolicy.generationEnd(service.endDate(), renewed);

        return end != null && next.isAfter(end) ? null : next;
    }

    private static @Nullable ServiceLink link(@Nullable PaymentServiceEntity entity) {
        return entity == null ? null : new ServiceLink(entity.getId(), entity.getTitle());
    }

    private Map<UUID, PaymentServiceEntity> successorsOf(PersonId owner, List<PaymentService> list) {
        List<UUID> ids = list.stream().map(PaymentService::id).toList();
        Map<UUID, PaymentServiceEntity> byOld = new HashMap<>();
        for (PaymentServiceEntity successor : services.findAllByRenewedFromIdInAndPersonId(ids, owner.value())) {
            byOld.put(successor.getRenewedFromId(), successor);
        }

        return byOld;
    }

    private Map<UUID, PaymentServiceEntity> predecessorsOf(PersonId owner, List<PaymentService> list) {
        Set<UUID> ids = new HashSet<>();
        for (PaymentService service : list) {
            if (service.renewedFromId() != null) {
                ids.add(service.renewedFromId());
            }
        }

        Map<UUID, PaymentServiceEntity> byId = new HashMap<>();
        if (!ids.isEmpty()) {
            for (PaymentServiceEntity predecessor : services.findAllByIdInAndPersonId(ids, owner.value())) {
                byId.put(predecessor.getId(), predecessor);
            }
        }

        return byId;
    }

    private Map<UUID, ServiceMethod> methodsOf(PersonId owner, List<PaymentService> list) {
        Set<UUID> ids = new HashSet<>();
        for (PaymentService service : list) {
            if (service.defaultMethodId() != null) {
                ids.add(service.defaultMethodId());
            }
        }

        Map<UUID, ServiceMethod> byId = new HashMap<>();
        if (!ids.isEmpty()) {
            for (PaymentMethodEntity method : methods.findAllByIdInAndPersonId(ids, owner.value())) {
                byId.put(method.getId(), PaymentMethodMapper.toServiceMethod(method));
            }
        }

        return byId;
    }

    private Map<UUID, Tag> tagsOf(PersonId owner, List<PaymentService> list) {
        Set<UUID> ids = new HashSet<>();
        list.forEach(service -> ids.addAll(service.tagIds()));
        Map<UUID, Tag> byId = new HashMap<>();
        if (!ids.isEmpty()) {
            for (Tag tag : tags.findAll(owner, ids)) {
                byId.put(tag.id(), tag);
            }
        }

        return byId;
    }
}
