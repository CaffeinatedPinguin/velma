package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentFilter;
import dev.velma.payments.ServiceLink;
import dev.velma.payments.ServiceMethod;
import dev.velma.payments.SettleMode;
import dev.velma.tags.Tag;
import dev.velma.tags.TagService;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The services of one person with their tag assignments, read once for one dashboard or statistics read,
 * and the lookups of tags and methods for the rows that are shown. Every lookup is one query.
 */
final class ReadContext {

    private final PersonId owner;

    private final PaymentFilter filter;

    private final Map<UUID, PaymentServiceEntity> services = new HashMap<>();

    private final Map<UUID, Set<UUID>> serviceTagIds = new HashMap<>();

    private final Set<UUID> renewed = new HashSet<>();

    ReadContext(
            PersonId owner,
            PaymentFilter filter,
            List<PaymentServiceEntity> serviceRows,
            List<PaymentServiceTagEntity> assignments) {
        this.owner = owner;
        this.filter = filter;
        for (PaymentServiceEntity service : serviceRows) {
            services.put(service.getId(), service);
            if (service.getRenewedFromId() != null) {
                renewed.add(service.getRenewedFromId());
            }
        }
        for (PaymentServiceTagEntity assignment : assignments) {
            serviceTagIds
                    .computeIfAbsent(assignment.getServiceId(), id -> new HashSet<>())
                    .add(assignment.getTagId());
        }
    }

    @Nullable
    PaymentServiceEntity service(@Nullable UUID id) {
        return id == null ? null : services.get(id);
    }

    boolean isRenewed(PaymentServiceEntity service) {
        return renewed.contains(service.getId());
    }

    Set<UUID> tagIdsOf(UUID serviceId) {
        return serviceTagIds.getOrDefault(serviceId, Set.of());
    }

    /** Whether the service passes the filter; the same rule as the one the occurrence queries apply. */
    boolean passes(PaymentServiceEntity service) {
        boolean tags = tagIdsOf(service.getId()).containsAll(filter.tagIds());
        boolean method = filter.methodId() == null || filter.methodId().equals(service.getDefaultMethodId());
        boolean mode = filter.settleMode() == null || filter.settleMode() == service.getSettleMode();
        return tags && method && mode;
    }

    Collection<PaymentServiceEntity> allServices() {
        return services.values();
    }

    ServiceLink linkOf(PaymentServiceEntity service) {
        return new ServiceLink(service.getId(), service.getTitle());
    }

    SettleMode modeOf(PaymentServiceEntity service) {
        return service.getSettleMode();
    }

    /** The tags by id for every id given, in one query. */
    Map<UUID, Tag> tagsById(TagService tags, Collection<UUID> ids) {
        Map<UUID, Tag> byId = new HashMap<>();
        if (!ids.isEmpty()) {
            for (Tag tag : tags.findAll(owner, new HashSet<>(ids))) {
                byId.put(tag.id(), tag);
            }
        }
        return byId;
    }

    /** The methods by id for every id given, in one query. */
    Map<UUID, ServiceMethod> methodsById(PaymentMethodRepository methods, Collection<UUID> ids) {
        Map<UUID, ServiceMethod> byId = new HashMap<>();
        if (!ids.isEmpty()) {
            for (PaymentMethodEntity method : methods.findAllByIdInAndPersonId(new HashSet<>(ids), owner.value())) {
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

    static List<Tag> pick(Map<UUID, Tag> byId, Collection<UUID> ids) {
        List<Tag> picked = new ArrayList<>(
                ids.stream().map(byId::get).filter(Objects::nonNull).toList());
        picked.sort(java.util.Comparator.comparing(Tag::name, String.CASE_INSENSITIVE_ORDER)
                .thenComparing(Tag::id));
        return picked;
    }
}
