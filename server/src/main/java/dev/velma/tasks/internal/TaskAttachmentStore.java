package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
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

    /** Requires that the task exists, belongs to the person and is not archived. */
    @Transactional(readOnly = true)
    public void requireActiveTask(PersonId owner, UUID taskId) {
        taskListGuard.visibleActive(owner, taskId);
    }

    /** The attached file ids of the task of the person, oldest link first. */
    @Transactional(readOnly = true)
    public List<UUID> fileIdsOf(PersonId owner, UUID taskId) {
        taskListGuard.visible(owner, taskId);
        return tasks.findAttachmentFileIdsByTaskIdAndPersonId(taskId, owner.value());
    }

    /**
     * Links the stored file to the task in the caller's transaction, locking the task row again so
     * a concurrent archive or delete decides the result under the same lock.
     */
    @Transactional
    public void link(PersonId owner, UUID taskId, UUID fileId) {
        taskListGuard.lock(owner);
        taskListGuard.lockedActive(owner, taskId);
        attachments.saveAndFlush(new TaskAttachmentEntity(owner, taskId, fileId));
    }

    /** Requires that the file is linked to this task of the person; otherwise a not-found error. */
    @Transactional(readOnly = true)
    public void requireLinked(PersonId owner, UUID taskId, UUID fileId) {
        taskListGuard.visible(owner, taskId);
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
