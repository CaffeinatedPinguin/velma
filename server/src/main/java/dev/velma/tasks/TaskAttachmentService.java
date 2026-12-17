package dev.velma.tasks;

import dev.velma.files.FileService;
import dev.velma.files.FileUpload;
import dev.velma.files.StoredFile;
import dev.velma.identity.PersonId;
import dev.velma.tasks.internal.TaskAttachmentStore;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * The public attachment service of a task: the shared file workflow stores the content without a
 * transaction, then links it under the task row lock; detaching removes the link and metadata before
 * the stored content.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TaskAttachmentService {

    private final TaskAttachmentStore store;

    private final FileService files;

    /** The attachments of the task of the person, oldest first. */
    public List<TaskAttachment> list(PersonId person, UUID taskId) {
        List<UUID> fileIds = store.fileIdsOf(person, taskId);
        List<TaskAttachment> result = new ArrayList<>(fileIds.size());
        for (UUID fileId : fileIds) {
            files.find(person, fileId).ifPresent(file -> result.add(toAttachment(file)));
        }
        return List.copyOf(result);
    }

    /** Stores the upload and links it to an active task of the person. */
    public TaskAttachment upload(PersonId person, UUID taskId, FileUpload upload) {
        store.requireActiveTask(person, taskId);
        StoredFile stored = files.attach(person, upload, file -> store.link(person, taskId, file.id()));
        log.info("Attached file {} to task {} of person {}.", stored.id(), taskId, person.value());
        return toAttachment(stored);
    }

    /** Detaches one file from the task; a foreign task or an unlinked file is not found. */
    public void delete(PersonId person, UUID taskId, UUID fileId) {
        store.requireLinked(person, taskId, fileId);
        StoredFile stored = files.find(person, fileId).orElseThrow(() -> new ApiException(CommonError.NOT_FOUND));
        files.detach(person, stored, () -> store.unlink(person, taskId, fileId));
        log.info("Detached file {} from task {} of person {}.", fileId, taskId, person.value());
    }

    /** Removes the files whose task was deleted after the link rows were cascaded away. */
    public void detachAfterTaskDeletion(PersonId person, List<UUID> fileIds) {
        for (UUID fileId : fileIds) {
            files.find(person, fileId).ifPresent(stored -> files.detach(person, stored, () -> {}));
        }
    }

    private static TaskAttachment toAttachment(StoredFile file) {
        return new TaskAttachment(
                file.id(), file.originalName(), file.contentType(), file.sizeBytes(), file.createdAt());
    }
}
