package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskError;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence steps of task attachments; every link change rechecks the task under its lock. */
@Component
@RequiredArgsConstructor
public class TaskAttachmentStore {

    private final TaskRepository tasks;

    private final TaskAttachmentRepository attachments;

    private final TaskListGuard taskListGuard;

    /** Requires that the task exists and belongs to the person. */
    private void requireTask(PersonId owner, UUID taskId) {
        if (tasks.findByIdAndPersonId(taskId, owner.value()).isEmpty()) {
            throw TaskError.TASK_NOT_FOUND.exception();
        }
    }

    /** Requires that the task exists, belongs to the person and is not archived. */
    @Transactional(readOnly = true)
    public void requireActiveTask(PersonId owner, UUID taskId) {
        TaskEntity task =
                tasks.findByIdAndPersonId(taskId, owner.value()).orElseThrow(TaskError.TASK_NOT_FOUND::exception);
        TaskListGuard.requireNotArchived(task);
    }

    /** The attached file ids of the task of the person, oldest link first. */
    @Transactional(readOnly = true)
    public List<UUID> fileIdsOf(PersonId owner, UUID taskId) {
        requireTask(owner, taskId);
        return tasks.findAttachmentFileIdsByTaskIdAndPersonId(taskId, owner.value());
    }

    /**
     * Links the stored file to the task in the caller's transaction, locking the task row again so
     * a concurrent archive or delete decides the result under the same lock.
     */
    @Transactional
    public void link(PersonId owner, UUID taskId, UUID fileId) {
        taskListGuard.lock(owner);
        TaskEntity task = tasks.findByIdAndPersonIdForUpdate(taskId, owner.value())
                .orElseThrow(TaskError.TASK_NOT_FOUND::exception);
        TaskListGuard.requireNotArchived(task);
        attachments.saveAndFlush(new TaskAttachmentEntity(owner, taskId, fileId));
    }

    /** Requires that the file is linked to this task of the person; otherwise a not-found error. */
    @Transactional(readOnly = true)
    public void requireLinked(PersonId owner, UUID taskId, UUID fileId) {
        requireTask(owner, taskId);
        if (attachments
                .findByTaskIdAndFileIdAndPersonId(taskId, fileId, owner.value())
                .isEmpty()) {
            throw new ApiException(CommonError.NOT_FOUND);
        }
    }

    /** Removes the link in the caller's transaction; a missing link rolls the whole detach back. */
    @Transactional
    public void unlink(PersonId owner, UUID taskId, UUID fileId) {
        TaskAttachmentEntity link = attachments
                .findByTaskIdAndFileIdAndPersonId(taskId, fileId, owner.value())
                .orElseThrow(() -> new ApiException(CommonError.NOT_FOUND));
        attachments.delete(link);
        attachments.flush();
    }
}
