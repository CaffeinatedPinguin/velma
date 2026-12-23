package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.tags.TagService;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Reads the tags and the methods of the listed rows and projections: the one-off tags, the catalog and the methods. */
@Component
@RequiredArgsConstructor
class DisplayLookups {

    private final PaymentOccurrenceTagRepository occurrenceTags;

    private final PaymentMethodRepository methods;

    private final TagService tags;

    DisplayData load(
            PersonId owner, ReadContext context, List<MonthRows.Entry> entries, List<PaymentServiceEntity> projected) {
        Map<UUID, List<UUID>> oneOffTags = oneOffTags(owner, entries);
        Set<UUID> tagIds = new TreeSet<>();
        Set<UUID> methodIds = new TreeSet<>();
        oneOffTags.values().forEach(tagIds::addAll);
        for (MonthRows.Entry entry : entries) {
            PaymentOccurrenceEntity entity = entry.getEntity();
            PaymentServiceEntity service = context.service(entity.getServiceId());
            if (service != null) {
                UUID serviceId = service.getId();
                tagIds.addAll(context.tagIdsOf(serviceId));
            }

            UUID methodId = MonthRows.methodIdOf(entity, service);
            if (methodId != null) {
                methodIds.add(methodId);
            }
        }

        for (PaymentServiceEntity service : projected) {
            UUID serviceId = service.getId();
            tagIds.addAll(context.tagIdsOf(serviceId));
            UUID defaultMethod = service.getDefaultMethodId();
            if (defaultMethod != null) {
                methodIds.add(defaultMethod);
            }
        }

        return new DisplayData(context.tagsById(tags, tagIds), context.methodsById(methods, methodIds), oneOffTags);
    }

    private Map<UUID, List<UUID>> oneOffTags(PersonId owner, List<MonthRows.Entry> entries) {
        List<UUID> oneOffIds = entries.stream()
                .filter(entry -> entry.getEntity().getServiceId() == null)
                .map(entry -> entry.getEntity().getId())
                .toList();

        Map<UUID, List<UUID>> byOccurrence = new HashMap<>();
        if (!oneOffIds.isEmpty()) {
            for (PaymentOccurrenceTagEntity assignment :
                    occurrenceTags.findAllByOccurrenceIdInAndPersonId(oneOffIds, owner.value())) {
                byOccurrence
                        .computeIfAbsent(assignment.getOccurrenceId(), id -> new ArrayList<>())
                        .add(assignment.getTagId());
            }
        }

        return byOccurrence;
    }
}
