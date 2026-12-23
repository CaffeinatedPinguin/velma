package dev.velma.payments;

import dev.velma.files.FileService;
import dev.velma.files.FileUpload;
import dev.velma.files.StoredFile;
import dev.velma.identity.PersonId;
import dev.velma.payments.internal.PaymentAttachmentStore;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * The attachments of services (documents of the contract) and of occurrences (invoices and proofs).
 * The shared file workflow stores the content without a transaction, then links it under the lock of
 * the parent; detaching removes the link and metadata before the stored content. The two kinds are
 * separate: a document of a service is not found through an occurrence and the other way round.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentAttachmentService {

    private final PaymentAttachmentStore store;

    private final FileService files;

    /** The documents of the service, oldest first. */
    public List<PaymentAttachment> listForService(PersonId person, UUID serviceId) {
        return toAttachments(person, store.serviceFileIds(person, serviceId));
    }

    /** The files of the occurrence, oldest first. */
    public List<PaymentAttachment> listForOccurrence(PersonId person, UUID occurrenceId) {
        return toAttachments(person, store.occurrenceFileIds(person, occurrenceId));
    }

    /** Stores the upload and links it to the service of the person. */
    public PaymentAttachment uploadToService(PersonId person, UUID serviceId, FileUpload upload) {
        store.requireService(person, serviceId);
        StoredFile stored = files.attach(
                person,
                upload,
                PaymentAttachmentTypes.ACCEPTED,
                file -> store.linkService(person, serviceId, file.id()));

        log.info("Attached file {} to payment service {} of person {}.", stored.id(), serviceId, person.value());
        return toAttachment(stored);
    }

    /** Stores the upload and links it to the occurrence of the person. */
    public PaymentAttachment uploadToOccurrence(PersonId person, UUID occurrenceId, FileUpload upload) {
        store.requireOccurrence(person, occurrenceId);
        StoredFile stored = files.attach(
                person,
                upload,
                PaymentAttachmentTypes.ACCEPTED,
                file -> store.linkOccurrence(person, occurrenceId, file.id()));

        log.info("Attached file {} to payment {} of person {}.", stored.id(), occurrenceId, person.value());
        return toAttachment(stored);
    }

    /** Detaches a document of the service; a file of another parent is not found and stays. */
    public void deleteFromService(PersonId person, UUID serviceId, UUID fileId) {
        store.requireServiceLink(person, serviceId, fileId);
        StoredFile stored = files.find(person, fileId).orElseThrow(() -> new ApiException(CommonError.NOT_FOUND));
        files.detach(person, stored, () -> store.unlinkService(person, serviceId, fileId));
        log.info("Detached file {} from payment service {} of person {}.", fileId, serviceId, person.value());
    }

    /** Detaches a file of the occurrence; a file of another parent is not found and stays. */
    public void deleteFromOccurrence(PersonId person, UUID occurrenceId, UUID fileId) {
        store.requireOccurrenceLink(person, occurrenceId, fileId);
        StoredFile stored = files.find(person, fileId).orElseThrow(() -> new ApiException(CommonError.NOT_FOUND));
        files.detach(person, stored, () -> store.unlinkOccurrence(person, occurrenceId, fileId));
        log.info("Detached file {} from payment {} of person {}.", fileId, occurrenceId, person.value());
    }

    private List<PaymentAttachment> toAttachments(PersonId person, List<UUID> fileIds) {
        List<PaymentAttachment> result = new ArrayList<>(fileIds.size());
        for (UUID fileId : fileIds) {
            files.find(person, fileId).ifPresent(file -> result.add(toAttachment(file)));
        }

        return List.copyOf(result);
    }

    private static PaymentAttachment toAttachment(StoredFile file) {
        return new PaymentAttachment(
                file.id(), file.originalName(), file.contentType(), file.sizeBytes(), file.createdAt());
    }
}
