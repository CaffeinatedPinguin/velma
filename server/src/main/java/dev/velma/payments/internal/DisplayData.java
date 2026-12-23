package dev.velma.payments.internal;

import dev.velma.payments.ServiceMethod;
import dev.velma.tags.Tag;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The tags and methods the listed rows and projections show, read once for the whole view. */
record DisplayData(Map<UUID, Tag> tags, Map<UUID, ServiceMethod> methods, Map<UUID, List<UUID>> oneOffTagIds) {

    @Nullable
    ServiceMethod method(@Nullable UUID id) {
        return id == null ? null : methods.get(id);
    }

    /** The tags of a service, picked and ordered by name. */
    List<Tag> tagsOfService(PaymentServiceEntity service, ReadContext context) {
        Set<UUID> ids = context.tagIdsOf(service.getId());
        return ReadContext.pick(tags, List.copyOf(ids));
    }

    /** The own tags of a one-off payment, otherwise the tags of its service. */
    List<Tag> tagsOf(PaymentOccurrenceEntity entity, @Nullable PaymentServiceEntity service, ReadContext context) {
        if (service != null) {
            return tagsOfService(service, context);
        }

        List<UUID> ids = oneOffTagIds.getOrDefault(entity.getId(), List.of());
        return ReadContext.pick(tags, ids);
    }
}
