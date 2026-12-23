package dev.velma.payments.internal;

import dev.velma.files.FileService;
import dev.velma.identity.PersonId;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.ReminderKind;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * What a write of a service cleans up in the transaction of the write: the pending reminders that the change
 * made pointless and, when occurrences go away, their files (the content is deleted after the commit).
 */
@Component
@RequiredArgsConstructor
class ServiceCleanup {

    /** The states of an occurrence nobody has settled: a renewal may replace such a period of the old service. */
    static final Set<PaymentStatus> OPEN_STATES = Set.of(PaymentStatus.EXPECTED, PaymentStatus.AWAITING_INVOICE);

    private static final List<ReminderKind> ALL_KINDS =
            List.of(ReminderKind.DUE_SOON, ReminderKind.MISSING_INVOICE, ReminderKind.SERVICE_END);

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentAttachmentStore attachments;

    private final ReminderCancellations cancellations;

    private final FileService files;

    /** The service goes away with its occurrences: every reminder and every file of the tree. */
    void beforeDelete(PersonId owner, UUID serviceId) {
        cancellations.serviceRemoved(owner, serviceId);
        files.detachAll(owner, attachments.fileIdsOfServiceTree(owner, serviceId));
    }

    /** The fields of the service changed: the kinds the change made stale. */
    void afterUpdate(PersonId owner, UUID serviceId, Set<ReminderKind> stale) {
        cancellations.serviceKinds(owner, serviceId, stale);
    }

    /** A new rhythm changes the periods that are not stored yet and the months that wait for an invoice. */
    void afterScheduleChange(PersonId owner, UUID serviceId) {
        cancellations.serviceKinds(owner, serviceId, List.of(ReminderKind.DUE_SOON, ReminderKind.MISSING_INVOICE));
    }

    /** A renewal removes the open scheduled occurrences from the cut on and ends the service. */
    void beforeRenewalCut(PersonId owner, UUID serviceId, LocalDate cut) {
        for (UUID reminded : occurrences.findRemindedScheduledFrom(serviceId, cut, OPEN_STATES)) {
            cancellations.snoozeOf(owner, reminded);
        }

        cancellations.serviceKinds(owner, serviceId, ALL_KINDS);
        files.detachAll(owner, attachments.fileIdsOfScheduledFrom(serviceId, cut, OPEN_STATES));
    }
}
