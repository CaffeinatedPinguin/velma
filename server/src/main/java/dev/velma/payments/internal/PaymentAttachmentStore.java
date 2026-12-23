package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The persistence steps of the attachments of services and occurrences. A link is written under the
 * lock of its parent (the service first, then the occurrence, ADR 0003), so a concurrent delete decides
 * the result under the same lock.
 */
@Component
@RequiredArgsConstructor
public class PaymentAttachmentStore {

    private final PaymentServiceRepository services;

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentServiceAttachmentRepository serviceLinks;

    private final PaymentOccurrenceAttachmentRepository occurrenceLinks;

    @Transactional(readOnly = true)
    public void requireService(PersonId owner, UUID serviceId) {
        if (services.findByIdAndPersonId(serviceId, owner.value()).isEmpty()) {
            throw PaymentError.PAYMENT_SERVICE_NOT_FOUND.exception();
        }
    }

    @Transactional(readOnly = true)
    public void requireOccurrence(PersonId owner, UUID occurrenceId) {
        if (occurrences.findByIdAndPersonId(occurrenceId, owner.value()).isEmpty()) {
            throw PaymentError.OCCURRENCE_NOT_FOUND.exception();
        }
    }

    @Transactional(readOnly = true)
    public List<UUID> serviceFileIds(PersonId owner, UUID serviceId) {
        requireService(owner, serviceId);
        return serviceLinks.findFileIds(serviceId, owner.value());
    }

    @Transactional(readOnly = true)
    public List<UUID> occurrenceFileIds(PersonId owner, UUID occurrenceId) {
        requireOccurrence(owner, occurrenceId);
        return occurrenceLinks.findFileIds(occurrenceId, owner.value());
    }

    /** Links the stored file to the service in the caller's transaction, under the lock of the service row. */
    @Transactional
    public void linkService(PersonId owner, UUID serviceId, UUID fileId) {
        if (services.findLockedByIdAndPersonId(serviceId, owner.value()).isEmpty()) {
            throw PaymentError.PAYMENT_SERVICE_NOT_FOUND.exception();
        }
        serviceLinks.saveAndFlush(new PaymentServiceAttachmentEntity(owner, serviceId, fileId));
    }

    /** Links the stored file to the occurrence under the locks of its service (when any) and of its row. */
    @Transactional
    public void linkOccurrence(PersonId owner, UUID occurrenceId, UUID fileId) {
        OccurrenceRoute route = occurrences
                .routeOf(occurrenceId, owner.value())
                .orElseThrow(PaymentError.OCCURRENCE_NOT_FOUND::exception);
        UUID serviceId = route.serviceId();
        if (serviceId != null) {
            if (services.findLockedByIdAndPersonId(serviceId, owner.value()).isEmpty()) {
                throw PaymentError.OCCURRENCE_NOT_FOUND.exception();
            }
        }
        if (occurrences.findLockedByIdAndPersonId(occurrenceId, owner.value()).isEmpty()) {
            throw PaymentError.OCCURRENCE_NOT_FOUND.exception();
        }
        occurrenceLinks.saveAndFlush(new PaymentOccurrenceAttachmentEntity(owner, occurrenceId, fileId));
    }

    /** Requires that the file is a document of this service; any other file is not found. */
    @Transactional(readOnly = true)
    public void requireServiceLink(PersonId owner, UUID serviceId, UUID fileId) {
        requireService(owner, serviceId);
        if (serviceLinks
                .findByServiceIdAndFileIdAndPersonId(serviceId, fileId, owner.value())
                .isEmpty()) {
            throw new ApiException(CommonError.NOT_FOUND);
        }
    }

    /** Requires that the file is attached to this occurrence; any other file is not found. */
    @Transactional(readOnly = true)
    public void requireOccurrenceLink(PersonId owner, UUID occurrenceId, UUID fileId) {
        requireOccurrence(owner, occurrenceId);
        if (occurrenceLinks
                .findByOccurrenceIdAndFileIdAndPersonId(occurrenceId, fileId, owner.value())
                .isEmpty()) {
            throw new ApiException(CommonError.NOT_FOUND);
        }
    }

    @Transactional
    public void unlinkService(PersonId owner, UUID serviceId, UUID fileId) {
        PaymentServiceAttachmentEntity link = serviceLinks
                .findByServiceIdAndFileIdAndPersonId(serviceId, fileId, owner.value())
                .orElseThrow(() -> new ApiException(CommonError.NOT_FOUND));
        serviceLinks.delete(link);
        serviceLinks.flush();
    }

    @Transactional
    public void unlinkOccurrence(PersonId owner, UUID occurrenceId, UUID fileId) {
        PaymentOccurrenceAttachmentEntity link = occurrenceLinks
                .findByOccurrenceIdAndFileIdAndPersonId(occurrenceId, fileId, owner.value())
                .orElseThrow(() -> new ApiException(CommonError.NOT_FOUND));
        occurrenceLinks.delete(link);
        occurrenceLinks.flush();
    }

    /** The files of a service and of all its occurrences, to remove with the service in its transaction. */
    List<UUID> fileIdsOfServiceTree(PersonId owner, UUID serviceId) {
        List<UUID> own = serviceLinks.findFileIds(serviceId, owner.value());
        List<UUID> ids = new ArrayList<>(own);
        ids.addAll(occurrenceLinks.findFileIdsOfService(serviceId));
        return ids;
    }

    /** The files of one occurrence, to remove with a one-off payment. */
    List<UUID> fileIdsOfOccurrence(UUID occurrenceId) {
        return occurrenceLinks.findFileIdsOfOccurrence(occurrenceId);
    }

    /** The files of the open scheduled occurrences a renewal removes. */
    List<UUID> fileIdsOfScheduledFrom(UUID serviceId, LocalDate from, Collection<PaymentStatus> states) {
        return occurrenceLinks.findFileIdsOfScheduledFrom(serviceId, from, states);
    }
}
