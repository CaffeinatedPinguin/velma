package dev.velma.tasks.web;

import java.net.URI;
import java.util.UUID;

/** The paths and the created-attachment location of the task attachment resource. */
final class TaskAttachmentPaths {

    static final String ATTACHMENTS = TaskPaths.TASK + "/attachments";

    static final String ATTACHMENT = ATTACHMENTS + "/{fileId}";

    private TaskAttachmentPaths() {}

    static URI locationOf(UUID taskId, UUID fileId) {
        return URI.create(TaskPaths.TASKS + "/" + taskId + "/attachments/" + fileId);
    }
}
