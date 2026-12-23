package dev.velma.tags.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.tags.Tag;
import dev.velma.tags.TagDraft;
import dev.velma.web.PageQuery;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence steps of the tag catalog; each call is its own transaction. */
@Component
@RequiredArgsConstructor
public class TagStore {

    private static final Set<String> SORTABLE_FIELDS = Set.of("name");

    private static final Sort.Order NAME_ORDER = Sort.Order.asc("name").ignoreCase();

    private static final Sort DEFAULT_SORT = Sort.by(NAME_ORDER);

    private final TagRepository tags;

    private final PersonService persons;

    @Transactional
    public Tag create(PersonId owner, TagDraft draft) {
        TagEntity saved = tags.saveAndFlush(new TagEntity(owner, draft));
        return TagMapper.toTag(saved);
    }

    @Transactional
    public Optional<Tag> update(PersonId owner, UUID id, TagDraft draft) {
        // Serialises with a tag deletion and a task write on the same person, so the row cannot
        // disappear between the read and the flush.
        persons.lock(owner);
        return tags.findByIdAndPersonId(id, owner.value()).map(entity -> {
            entity.apply(draft);
            tags.flush();

            return TagMapper.toTag(entity);
        });
    }

    @Transactional
    public boolean delete(PersonId owner, UUID id) {
        // Serialises with a task write on the same person, so an assignment never races the tag FK.
        persons.lock(owner);
        Optional<TagEntity> found = tags.findByIdAndPersonId(id, owner.value());
        if (found.isEmpty()) {
            return false;
        }

        tags.delete(found.orElseThrow());
        return true;
    }

    @Transactional(readOnly = true)
    public Optional<Tag> find(PersonId owner, UUID id) {
        return tags.findByIdAndPersonId(id, owner.value()).map(TagMapper::toTag);
    }

    @Transactional(readOnly = true)
    public Page<Tag> page(PersonId owner, PageQuery query) {
        Pageable pageable = pageableOf(query);
        return tags.findAllByPersonId(owner.value(), pageable).map(TagMapper::toTag);
    }

    @Transactional(readOnly = true)
    public List<Tag> findAll(PersonId owner, Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }

        return tags.findAllByPersonIdAndIdIn(owner.value(), ids).stream()
                .map(TagMapper::toTag)
                .toList();
    }

    @Transactional(readOnly = true)
    public long countOwned(PersonId owner, Collection<UUID> ids) {
        return tags.countByPersonIdAndIdIn(owner.value(), ids);
    }

    @Transactional(readOnly = true)
    public List<Tag> search(PersonId owner, String pattern, int limit) {
        Pageable pageable = PageRequest.of(0, limit);
        return tags.search(owner.value(), pattern, pageable).stream()
                .map(TagMapper::toTag)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UUID> resolveIds(PersonId owner, Collection<String> normalizedNames) {
        if (normalizedNames.isEmpty()) {
            return List.of();
        }

        return tags.findIdsByPersonIdAndNormalizedNameIn(owner.value(), normalizedNames);
    }

    private static Pageable pageableOf(PageQuery query) {
        Pageable pageable = query.toPageable(SORTABLE_FIELDS);
        List<Sort.Order> orders = new ArrayList<>();
        for (Sort.Order order : pageable.getSort()) {
            orders.add(order.ignoreCase());
        }

        Sort sort = orders.isEmpty() ? DEFAULT_SORT : Sort.by(orders);
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
    }
}
