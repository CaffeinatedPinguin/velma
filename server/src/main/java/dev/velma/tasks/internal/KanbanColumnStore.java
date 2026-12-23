package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.tasks.CatalogPositions;
import dev.velma.tasks.KanbanColumn;
import dev.velma.tasks.KanbanColumnDraft;
import dev.velma.tasks.TaskError;
import dev.velma.web.PageQuery;
import java.util.ArrayList;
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

/** The persistence steps of the kanban-column catalog; each call is its own transaction. */
@Component
@RequiredArgsConstructor
public class KanbanColumnStore {

    private static final Set<String> SORTABLE_FIELDS = Set.of("position");

    private static final Sort DEFAULT_SORT = Sort.by(Sort.Order.asc("position"));

    private final KanbanColumnRepository columns;

    private final TaskListRepository lists;

    private final PersonService persons;

    private final KanbanCardStore cards;

    @Transactional(readOnly = true)
    public Page<KanbanColumn> page(PersonId owner, UUID listId, PageQuery query) {
        requireList(owner, listId);
        Pageable pageable = pageableOf(query);

        return columns.findAllByPersonIdAndListId(owner.value(), listId, pageable)
                .map(KanbanColumnMapper::toKanbanColumn);
    }

    @Transactional
    public KanbanColumn create(PersonId owner, UUID listId, KanbanColumnDraft draft) {
        lockList(owner, listId);
        int position = (int) columns.countByPersonIdAndListId(owner.value(), listId) + CatalogPositions.FIRST_POSITION;
        KanbanColumnEntity saved = columns.saveAndFlush(new KanbanColumnEntity(owner, listId, draft, position));

        return KanbanColumnMapper.toKanbanColumn(saved);
    }

    @Transactional
    public Optional<KanbanColumn> rename(PersonId owner, UUID listId, UUID id, KanbanColumnDraft draft) {
        lockList(owner, listId);
        return columns.findByIdAndPersonIdAndListId(id, owner.value(), listId).map(entity -> {
            entity.rename(draft);
            columns.flush();

            return KanbanColumnMapper.toKanbanColumn(entity);
        });
    }

    @Transactional
    public boolean delete(PersonId owner, UUID listId, UUID id) {
        persons.lock(owner);
        lockList(owner, listId);
        Optional<KanbanColumnEntity> found = columns.findByIdAndPersonIdAndListId(id, owner.value(), listId);
        if (found.isEmpty()) {
            return false;
        }

        cards.clearColumn(owner, id);
        columns.delete(found.orElseThrow());
        columns.flush();
        List<KanbanColumnEntity> remaining =
                columns.findAllByPersonIdAndListIdOrderByPositionAsc(owner.value(), listId);

        CatalogPositions.renumber(remaining, KanbanColumnEntity::moveTo);
        columns.flush();

        return true;
    }

    @Transactional
    public List<KanbanColumn> move(PersonId owner, UUID listId, UUID id, int targetPosition) {
        lockList(owner, listId);
        List<KanbanColumnEntity> stored = columns.findAllByPersonIdAndListIdOrderByPositionAsc(owner.value(), listId);
        List<KanbanColumnEntity> ordered = new ArrayList<>(stored);
        int current = CatalogPositions.indexOf(ordered, column -> column.getId().equals(id));
        if (current < 0) {
            throw TaskError.KANBAN_COLUMN_NOT_FOUND.exception();
        }

        KanbanColumnEntity moving = ordered.remove(current);
        int target = CatalogPositions.insertIndex(targetPosition, ordered.size());
        ordered.add(target, moving);
        CatalogPositions.renumber(ordered, KanbanColumnEntity::moveTo);
        columns.flush();

        return ordered.stream().map(KanbanColumnMapper::toKanbanColumn).toList();
    }

    private void requireList(PersonId owner, UUID listId) {
        if (!lists.existsByIdAndPersonId(listId, owner.value())) {
            throw TaskError.TASK_LIST_NOT_FOUND.exception();
        }
    }

    private void lockList(PersonId owner, UUID listId) {
        if (lists.findByIdAndPersonIdForUpdate(listId, owner.value()).isEmpty()) {
            throw TaskError.TASK_LIST_NOT_FOUND.exception();
        }
    }

    private static Pageable pageableOf(PageQuery query) {
        Pageable pageable = query.toPageable(SORTABLE_FIELDS);
        Sort sort = pageable.getSort().isSorted() ? pageable.getSort() : DEFAULT_SORT;

        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
    }
}
