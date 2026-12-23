package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.ServiceMethod;
import dev.velma.tags.Tag;
import dev.velma.tags.TagService;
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

/** The tags and the methods one occurrence shows, each read with a constant number of queries. */
@Component
@RequiredArgsConstructor
class OccurrenceLookups {

    private final PaymentServiceTagRepository serviceTags;

    private final PaymentOccurrenceTagRepository occurrenceTags;

    private final PaymentMethodRepository methods;

    private final TagService tags;

    /** The own tags of a one-off payment, otherwise the tags of its service. */
    List<Tag> tagsOf(PersonId owner, PaymentOccurrenceEntity entity) {
        UUID serviceId = entity.getServiceId();
        List<UUID> ids = serviceId == null ? oneOffTagIds(owner, entity) : serviceTagIds(owner, serviceId);
        if (ids.isEmpty()) {
            return List.of();
        }

        Map<UUID, Tag> byId = new HashMap<>();
        for (Tag tag : tags.findAll(owner, ids)) {
            byId.put(tag.id(), tag);
        }

        return ids.stream().map(byId::get).filter(Objects::nonNull).toList();
    }

    private List<UUID> oneOffTagIds(PersonId owner, PaymentOccurrenceEntity entity) {
        List<PaymentOccurrenceTagEntity> rows =
                occurrenceTags.findAllByOccurrenceIdAndPersonId(entity.getId(), owner.value());

        return rows.stream().map(PaymentOccurrenceTagEntity::getTagId).toList();
    }

    private List<UUID> serviceTagIds(PersonId owner, UUID serviceId) {
        List<PaymentServiceTagEntity> rows = serviceTags.findAllByServiceIdAndPersonId(serviceId, owner.value());
        return rows.stream().map(PaymentServiceTagEntity::getTagId).toList();
    }

    /** The suggested and the settled method by id, in one query. */
    Map<UUID, ServiceMethod> methodsOf(PersonId owner, @Nullable UUID suggested, @Nullable UUID settled) {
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
                byId.put(method.getId(), PaymentMethodMapper.toServiceMethod(method));
            }
        }

        return byId;
    }
}
