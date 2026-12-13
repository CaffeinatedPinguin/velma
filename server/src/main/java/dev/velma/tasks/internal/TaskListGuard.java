package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.tasks.TaskError;
import dev.velma.tasks.TaskListService;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/** The guards of a task write: the target list exists and a state change is allowed for the stored task. */
@Component
@RequiredArgsConstructor
class TaskListGuard {

    private static final String LIST_POINTER = "/listId";

    private final TaskListService lists;

    private final PersonService persons;

    /** Serialises the write with the other writes of the same person. */
    void lock(PersonId owner) {
        persons.lock(owner);
    }

    void require(PersonId owner, @Nullable UUID listId) {
        if (listId != null && lists.find(owner, listId).isEmpty()) {
            throw ApiException.atField(TaskError.TASK_LIST_NOT_FOUND, LIST_POINTER);
        }
    }

    static void requireNotArchived(TaskEntity entity) {
        if (entity.getArchivedAt() != null) {
            throw TaskError.TASK_ARCHIVED.exception();
        }
    }

    /** Refuses the completion of a repeating task: only its occurrences are settled, never the series. */
    static void requireNotRecurring(TaskEntity entity) {
        if (entity.getRecurrence() != null) {
            throw new ApiException(CommonError.BAD_REQUEST);
        }
    }
}
