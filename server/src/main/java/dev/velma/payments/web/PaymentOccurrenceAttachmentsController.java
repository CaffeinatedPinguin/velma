package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentAttachment;
import dev.velma.payments.PaymentAttachmentService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.net.URI;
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

/** The HTTP adapter of the files of one payment of the authenticated person. */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentOccurrenceAttachmentsController {

    private final PaymentAttachmentService attachments;

    @UploadPaymentOccurrenceAttachmentOperation
    @PostMapping(
            path = PaymentPaths.OCCURRENCE_ATTACHMENTS,
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE,
            produces = PaymentPaths.JSON)
    ResponseEntity<PaymentAttachmentResponse> uploadOccurrenceAttachment(
            @PathVariable UUID id,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true) @RequestPart("file")
                    MultipartFile file,
            CurrentUser user) {
        PaymentAttachment attachment =
                attachments.uploadToOccurrence(personIdOf(user), id, PaymentAttachmentUpload.from(file));

        var location = URI.create(PaymentPaths.OCCURRENCES + "/" + id + "/attachments/" + attachment.fileId());
        return ResponseEntity.created(location).body(PaymentAttachmentResponse.from(attachment));
    }

    @ListPaymentOccurrenceAttachmentsOperation
    @GetMapping(path = PaymentPaths.OCCURRENCE_ATTACHMENTS, produces = PaymentPaths.JSON)
    List<PaymentAttachmentResponse> listOccurrenceAttachments(@PathVariable UUID id, CurrentUser user) {
        return attachments.listForOccurrence(personIdOf(user), id).stream()
                .map(PaymentAttachmentResponse::from)
                .toList();
    }

    @DeletePaymentOccurrenceAttachmentOperation
    @DeleteMapping(path = PaymentPaths.OCCURRENCE_ATTACHMENT)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteOccurrenceAttachment(@PathVariable UUID id, @PathVariable UUID fileId, CurrentUser user) {
        attachments.deleteFromOccurrence(personIdOf(user), id, fileId);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
