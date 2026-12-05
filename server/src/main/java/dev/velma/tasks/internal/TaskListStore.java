package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.tasks.TaskError;
import dev.velma.tasks.TaskList;
import dev.velma.tasks.TaskListDraft;
import dev.velma.tasks.TaskListPositions;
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

/** The persistence steps of the task-list catalog; each call is its own transaction. */
@Component
@RequiredArgsConstructor
public class TaskListStore {

    private static final Set<String> SORTABLE_FIELDS = Set.of("position");

    private static final Sort DEFAULT_SORT = Sort.by(Sort.Order.asc("position"));

    private final TaskListRepository lists;

    private final TaskRepository tasks;

    private final PersonService persons;

    @Transactional
    public TaskList create(PersonId owner, TaskListDraft draft) {
        lockPerson(owner);
        int position = (int) lists.countByPersonId(owner.value()) + TaskListPositions.FIRST_POSITION;
        TaskListEntity saved = lists.saveAndFlush(new TaskListEntity(owner, draft, position));
        return TaskListMapper.toTaskList(saved);
    }

    @Transactional
    public Optional<TaskList> rename(PersonId owner, UUID id, TaskListDraft draft) {
        lockPerson(owner);
        return lists.findByIdAndPersonId(id, owner.value()).map(entity -> {
            entity.rename(draft);
            lists.flush();
            return TaskListMapper.toTaskList(entity);
        });
    }

    @Transactional
    public Optional<TaskList> setArchived(PersonId owner, UUID id, boolean archived) {
        lockPerson(owner);
        return lists.findByIdAndPersonId(id, owner.value()).map(entity -> {
            entity.changeArchived(archived);
            lists.flush();
            return TaskListMapper.toTaskList(entity);
        });
    }

    @Transactional
    public boolean delete(PersonId owner, UUID id) {
        lockPerson(owner);
        Optional<TaskListEntity> found = lists.findByIdAndPersonId(id, owner.value());
        if (found.isEmpty()) {
            return false;
        }
        if (tasks.countByPersonIdAndListId(owner.value(), id) > 0) {
            throw TaskError.TASK_LIST_NOT_EMPTY.exception();
        }
        lists.delete(found.orElseThrow());
        lists.flush();
        List<TaskListEntity> remaining = lists.findAllByPersonIdOrderByPositionAsc(owner.value());
        renumber(remaining);
        lists.flush();
        return true;
    }

    @Transactional
    public List<TaskList> move(PersonId owner, UUID id, int targetPosition) {
        lockPerson(owner);
        List<TaskListEntity> stored = lists.findAllByPersonIdOrderByPositionAsc(owner.value());
        List<TaskListEntity> ordered = new ArrayList<>(stored);
        int current = indexOf(ordered, id);
        if (current < 0) {
            throw TaskError.TASK_LIST_NOT_FOUND.exception();
        }
        TaskListEntity moving = ordered.remove(current);
        int target = TaskListPositions.insertIndex(targetPosition, ordered.size());
        ordered.add(target, moving);
        renumber(ordered);
        lists.flush();
        return ordered.stream().map(TaskListMapper::toTaskList).toList();
    }

    @Transactional(readOnly = true)
    public Optional<TaskList> find(PersonId owner, UUID id) {
        return lists.findByIdAndPersonId(id, owner.value()).map(TaskListMapper::toTaskList);
    }

    @Transactional(readOnly = true)
    public Page<TaskList> page(PersonId owner, boolean archived, PageQuery query) {
        Pageable pageable = pageableOf(query);
        return lists.findAllByPersonIdAndArchived(owner.value(), archived, pageable)
                .map(TaskListMapper::toTaskList);
    }

    private void lockPerson(PersonId owner) {
        persons.lock(owner);
    }

    private static Pageable pageableOf(PageQuery query) {
        Pageable pageable = query.toPageable(SORTABLE_FIELDS);
        Sort sort = pageable.getSort().isSorted() ? pageable.getSort() : DEFAULT_SORT;
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
    }

    private static int indexOf(List<TaskListEntity> ordered, UUID id) {
        for (int index = 0; index < ordered.size(); index++) {
            if (ordered.get(index).getId().equals(id)) {
                return index;
            }
        }
        return -1;
    }

    private static void renumber(List<TaskListEntity> ordered) {
        int position = TaskListPositions.FIRST_POSITION;
        for (TaskListEntity list : ordered) {
            list.moveTo(position);
            position++;
        }
    }
}
