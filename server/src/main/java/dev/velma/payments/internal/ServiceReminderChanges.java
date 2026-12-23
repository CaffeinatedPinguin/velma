package dev.velma.payments.internal;

import dev.velma.payments.PaymentServiceDraft;
import dev.velma.payments.ServiceReminders;
import dev.velma.payments.domain.ReminderKind;
import java.util.EnumSet;
import java.util.Objects;
import java.util.Set;

/** Which pending reminders of a service a change of its fields makes stale. */
final class ServiceReminderChanges {

    private ServiceReminderChanges() {}

    /**
     * The kinds whose pending deliveries the new fields make stale: every kind when the end date or a text
     * the messages show (title, default amount, currency) changes, otherwise the kinds whose override changed.
     */
    static Set<ReminderKind> staleKinds(PaymentServiceEntity entity, PaymentServiceDraft draft) {
        boolean text = !Objects.equals(entity.getTitle(), draft.title())
                || !Objects.equals(entity.getDefaultAmount(), draft.defaultAmount())
                || !Objects.equals(entity.getCurrency(), draft.currency())
                || !Objects.equals(entity.getEndDate(), draft.endDate());

        ServiceReminders before = entity.reminders();
        ServiceReminders after = draft.reminders();
        Set<ReminderKind> kinds = EnumSet.noneOf(ReminderKind.class);
        if (text || !before.dueSoon().equals(after.dueSoon())) {
            kinds.add(ReminderKind.DUE_SOON);
        }

        if (text || !before.missingInvoice().equals(after.missingInvoice())) {
            kinds.add(ReminderKind.MISSING_INVOICE);
        }

        if (text || !before.serviceEnd().equals(after.serviceEnd())) {
            kinds.add(ReminderKind.SERVICE_END);
        }

        return kinds;
    }
}
