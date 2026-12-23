package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskAttachment;
import dev.velma.tasks.TaskAttachmentService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** The HTTP adapter of the attachments of one task of the authenticated person. */
@Tag(name = "tasks")
@RestController
@RequiredArgsConstructor
final class TaskAttachmentsController {

    private final TaskAttachmentService attachments;

    @UploadTaskAttachmentOperation
    @PostMapping(
            path = TaskAttachmentPaths.ATTACHMENTS,
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE,
            produces = TaskPaths.JSON)
    ResponseEntity<TaskAttachmentResponse> uploadTaskAttachment(
            @PathVariable UUID id,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true) @RequestPart("file")
                    MultipartFile file,
            CurrentUser user) {
        TaskAttachment attachment = attachments.upload(personIdOf(user), id, TaskAttachmentUpload.from(file));
        TaskAttachmentResponse response = TaskAttachmentResponse.from(attachment);
        UUID fileId = attachment.fileId();
        var location = TaskAttachmentPaths.locationOf(id, fileId);

        return ResponseEntity.created(location).body(response);
    }

    @ListTaskAttachmentsOperation
    @GetMapping(path = TaskAttachmentPaths.ATTACHMENTS, produces = TaskPaths.JSON)
    List<TaskAttachmentResponse> listTaskAttachments(@PathVariable UUID id, CurrentUser user) {
        return attachments.list(personIdOf(user), id).stream()
                .map(TaskAttachmentResponse::from)
                .toList();
    }

    @DeleteTaskAttachmentOperation
    @DeleteMapping(path = TaskAttachmentPaths.ATTACHMENT)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteTaskAttachment(@PathVariable UUID id, @PathVariable UUID fileId, CurrentUser user) {
        attachments.delete(personIdOf(user), id, fileId);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
