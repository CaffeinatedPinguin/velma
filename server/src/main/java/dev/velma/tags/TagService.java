package dev.velma.tags;

import dev.velma.identity.PersonId;
import dev.velma.tags.internal.TagStore;
import dev.velma.web.ApiException;
import dev.velma.web.LikePattern;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Supplier;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;

/** The public tag catalog: CRUD for one person and the operations other modules may call. */
@Slf4j
@Service
@RequiredArgsConstructor
public class TagService {

    /** The only integrity violation the catalog turns into a conflict; anything else stays a 500. */
    private static final String DUPLICATE_NAME_CONSTRAINT = "tag_person_normalized_name_uk";

    private static final String NAME_POINTER = "/name";

    private static final String TAG_POINTER = "/tags";

    private final TagStore store;

    private final TagUsageCounter usage;

    /** One page of the person's tags, sorted case-insensitively by name, with usage counts. */
    public PageResponse<Tag> list(PersonId person, PageQuery query) {
        Page<Tag> page = store.page(person, query);
        List<Tag> tags = page.getContent();
        List<UUID> ids = idsOf(tags);
        Map<UUID, Long> counts = usage.counts(person, ids);
        List<Tag> items = tags.stream().map(tag -> withUsage(tag, counts)).toList();

        return new PageResponse<>(
                items, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    /** The tag of the person with its usage count; empty for a missing or another person's tag. */
    public Optional<Tag> find(PersonId person, UUID id) {
        return store.find(person, id).map(tag -> withUsage(person, tag));
    }

    /** The tag of the person or a not-found error. */
    public Tag get(PersonId person, UUID id) {
        return find(person, id).orElseThrow(TagError.TAG_NOT_FOUND::exception);
    }

    /**
     * Creates a tag; a name already used by the person, in any letter case, is a conflict. A new tag
     * has no usages, so the counters stay untouched after the write.
     */
    public Tag create(PersonId person, TagDraft draft) {
        TagDraft valid = requireValid(draft);
        Tag created = write(() -> store.create(person, valid));
        log.info("Created tag {} of person {}.", created.id(), person.value());

        return created.withUsageCount(0L);
    }

    /**
     * Renames and recolors a tag; the id stays the same and a taken name is a conflict. The usage
     * count is read before the write, so a failing counter cannot leave a committed rename.
     */
    public Tag update(PersonId person, UUID id, TagDraft draft) {
        TagDraft valid = requireValid(draft);
        long usageCount =
                find(person, id).orElseThrow(TagError.TAG_NOT_FOUND::exception).usageCount();

        Tag updated = write(() -> store.update(person, id, valid).orElseThrow(TagError.TAG_NOT_FOUND::exception));
        log.info("Updated tag {} of person {}.", id, person.value());

        return updated.withUsageCount(usageCount);
    }

    /** Removes the tag and its assignments; a missing or another person's tag is not found. */
    public void delete(PersonId person, UUID id) {
        if (!store.delete(person, id)) {
            log.debug("Rejected a tag delete: tag {} of person {} does not exist.", id, person.value());
            throw TagError.TAG_NOT_FOUND.exception();
        }

        log.info("Deleted tag {} of person {}.", id, person.value());
    }

    /** The tags of the person for a set of ids in one query, each with its summed usage count. */
    public List<Tag> findAll(PersonId person, Collection<UUID> tagIds) {
        List<Tag> tags = store.findAll(person, tagIds);
        Map<UUID, Long> counts = usage.counts(person, idsOf(tags));

        return tags.stream().map(tag -> withUsage(tag, counts)).toList();
    }

    /** The person's tags whose name contains the trimmed text, sorted by name and id. */
    public List<Tag> search(PersonId person, String text, int limit) {
        String stripped = text.strip();
        if (stripped.isEmpty() || limit < 1) {
            log.debug("Skipped a tag search of person {}: empty text or limit {}.", person.value(), limit);
            return List.of();
        }

        String pattern = LikePattern.contains(stripped);
        List<Tag> tags = store.search(person, pattern, limit);
        log.debug("Tag search of person {} found {} tags (limit {}).", person.value(), tags.size(), limit);
        Map<UUID, Long> counts = usage.counts(person, idsOf(tags));

        return tags.stream().map(tag -> withUsage(tag, counts)).toList();
    }

    /** The same tag search for a caller that carries only the person id. */
    public List<Tag> search(UUID person, String text, int limit) {
        return search(new PersonId(person), text, limit);
    }

    /** The ids of the person's tags with the given normalized names; unknown names are absent. */
    public List<UUID> resolveIds(PersonId person, Collection<String> normalizedNames) {
        List<UUID> ids = store.resolveIds(person, Set.copyOf(normalizedNames));
        log.debug("Resolved {} tag names of person {} to {} tags.", normalizedNames.size(), person.value(), ids.size());

        return ids;
    }

    /** The same tag-name resolution for a caller that carries only the person id. */
    public List<UUID> resolveIds(UUID person, Collection<String> normalizedNames) {
        return resolveIds(new PersonId(person), normalizedNames);
    }

    /** Requires that every id belongs to a tag of the person; otherwise the tag is not found. */
    public void requireOwned(PersonId person, Collection<UUID> tagIds) {
        Set<UUID> unique = Set.copyOf(tagIds);
        if (unique.isEmpty()) {
            return;
        }

        long owned = store.countOwned(person, unique);
        if (owned != unique.size()) {
            log.debug("Rejected tag ids of person {}: {} of {} tags are owned.", person.value(), owned, unique.size());
            throw ApiException.atField(TagError.TAG_NOT_FOUND, TAG_POINTER);
        }
    }

    private static TagDraft requireValid(TagDraft draft) {
        if (!TagNames.isValid(draft.name())) {
            throw ApiException.atField(TagError.TAG_NAME_INVALID, NAME_POINTER);
        }

        return draft;
    }

    /** Runs a write and maps only the tag name uniqueness violation to the public conflict. */
    private static Tag write(Supplier<Tag> operation) {
        try {
            return operation.get();
        } catch (DataIntegrityViolationException exception) {
            if (!isDuplicateName(exception)) {
                throw exception;
            }

            log.debug("Rejected a tag write: the normalized name is already taken.", exception);
            throw TagError.TAG_NAME_TAKEN.exception();
        }
    }

    private static boolean isDuplicateName(DataIntegrityViolationException exception) {
        Throwable cause = exception.getCause();
        while (cause != null) {
            boolean duplicate = cause instanceof ConstraintViolationException violation
                    && DUPLICATE_NAME_CONSTRAINT.equals(violation.getConstraintName());

            if (duplicate) {
                return true;
            }

            cause = cause.getCause();
        }

        return false;
    }

    private static List<UUID> idsOf(List<Tag> tags) {
        return tags.stream().map(Tag::id).toList();
    }

    private static long countOf(Map<UUID, Long> counts, UUID id) {
        return counts.getOrDefault(id, 0L);
    }

    private Tag withUsage(PersonId person, Tag tag) {
        UUID id = tag.id();
        long count = usage.count(person, id);

        return tag.withUsageCount(count);
    }

    private static Tag withUsage(Tag tag, Map<UUID, Long> counts) {
        UUID id = tag.id();
        long count = countOf(counts, id);

        return tag.withUsageCount(count);
    }
}
