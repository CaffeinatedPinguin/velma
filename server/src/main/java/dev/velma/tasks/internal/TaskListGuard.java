package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.tasks.TaskError;
import dev.velma.tasks.TaskListService;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * The guards of a task write and the load-and-check calls of the stores: the target list exists, the
 * task of the owner is loaded (another person's task is "not found") and a state change is allowed for the
 * stored task. The caller takes the person lock first; the locked variants then take the row lock, so
 * the lock order stays person, then row.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class TaskListGuard {

    private static final String LIST_POINTER = "/listId";

    private final TaskListService lists;

    private final PersonService persons;

    private final TaskRepository tasks;

    /** Serialises the write with the other writes of the same person. */
    void lock(PersonId owner) {
        persons.lock(owner);
    }

    void require(PersonId owner, @Nullable UUID listId) {
        if (listId != null && lists.find(owner, listId).isEmpty()) {
            throw ApiException.atField(TaskError.TASK_LIST_NOT_FOUND, LIST_POINTER);
        }
    }

    /** The task of the owner under its row lock, or TASK_NOT_FOUND. */
    TaskEntity locked(PersonId owner, UUID id) {
        return tasks.findByIdAndPersonIdForUpdate(id, owner.value()).orElseThrow(() -> missing(owner, id));
    }

    /** The task of the owner under its row lock, or TASK_NOT_FOUND / TASK_ARCHIVED. */
    TaskEntity lockedActive(PersonId owner, UUID id) {
        TaskEntity task = locked(owner, id);
        requireActive(task);

        return task;
    }

    /** The task of the owner without a lock, or TASK_NOT_FOUND. */
    TaskEntity visible(PersonId owner, UUID id) {
        return tasks.findByIdAndPersonId(id, owner.value()).orElseThrow(() -> missing(owner, id));
    }

    /** The task of the owner without a lock, or TASK_NOT_FOUND / TASK_ARCHIVED. */
    TaskEntity visibleActive(PersonId owner, UUID id) {
        TaskEntity task = visible(owner, id);
        requireActive(task);

        return task;
    }

    /** Refuses an archived task. */
    static void requireActive(TaskEntity task) {
        if (task.getArchivedAt() != null) {
            throw TaskError.TASK_ARCHIVED.exception();
        }
    }

    /** Refuses the completion of a repeating task: only its occurrences are settled, never the series. */
    static void requireNotRecurring(TaskEntity entity) {
        if (entity.getRecurrence() != null) {
            throw new ApiException(CommonError.BAD_REQUEST);
        }
    }

    private static ApiException missing(PersonId owner, UUID id) {
        log.info("Rejected a request: task {} of person {} does not exist.", id, owner.value());
        return TaskError.TASK_NOT_FOUND.exception();
    }
}
