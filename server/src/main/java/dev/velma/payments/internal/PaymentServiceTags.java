package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.tags.TagService;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** The tag assignments of services; each call runs inside the caller's transaction. */
@Component
@RequiredArgsConstructor
class PaymentServiceTags {

    private final PaymentServiceTagRepository assignments;

    private final TagService tags;

    /** Rejects a tag that does not belong to the person, before any assignment is written. */
    void requireOwned(PersonId owner, List<UUID> tagIds) {
        tags.requireOwned(owner, tagIds);
    }

    /** Replaces every tag assignment of the service with the requested set. */
    void replace(PersonId owner, UUID serviceId, List<UUID> tagIds) {
        assignments.deleteAllByServiceIdAndPersonId(serviceId, owner.value());
        assignments.flush();
        List<PaymentServiceTagEntity> rows = tagIds.stream()
                .map(tagId -> new PaymentServiceTagEntity(owner, serviceId, tagId))
                .toList();

        assignments.saveAll(rows);
    }

    /** The tag ids of one service. */
    List<UUID> tagIdsOf(PaymentServiceEntity service) {
        return assignments.findAllByServiceIdAndPersonId(service.getId(), service.getPersonId()).stream()
                .map(PaymentServiceTagEntity::getTagId)
                .toList();
    }

    /** The tag ids of every service of one page, read with one query. */
    Map<UUID, List<UUID>> tagIdsByService(PersonId owner, Collection<UUID> serviceIds) {
        if (serviceIds.isEmpty()) {
            return Map.of();
        }

        Map<UUID, List<UUID>> byService = new HashMap<>();
        for (PaymentServiceTagEntity assignment :
                assignments.findAllByServiceIdInAndPersonId(serviceIds, owner.value())) {
            byService
                    .computeIfAbsent(assignment.getServiceId(), ignored -> new ArrayList<>())
                    .add(assignment.getTagId());
        }

        return byService;
    }
}
