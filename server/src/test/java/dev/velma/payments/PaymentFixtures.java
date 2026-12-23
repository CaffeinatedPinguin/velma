package dev.velma.payments;

import dev.velma.identity.Person;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.payments.domain.ScheduleUnit;
import dev.velma.payments.domain.ScheduleVariant;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** Builds the drafts of payment services and one-off payments for the tests that call the module services. */
final class PaymentFixtures {

    private PaymentFixtures() {}

    static PaymentServiceDraft draft(
            String title, ServiceReminders reminders, @Nullable LocalDate endDate, SettleMode mode) {
        return new PaymentServiceDraft(
                ServiceType.BILL,
                title,
                null,
                List.of(),
                null,
                new BigDecimal("49.90"),
                "PLN",
                mode,
                endDate == null ? true : false,
                endDate,
                ProviderDetails.EMPTY,
                reminders);
    }

    static ServiceReminders dueSoon(ReminderOverride override) {
        return new ServiceReminders(override, ReminderOverride.INHERIT, ReminderOverride.INHERIT);
    }

    static ServiceReminders missingInvoice(ReminderOverride override) {
        return new ServiceReminders(ReminderOverride.INHERIT, override, ReminderOverride.INHERIT);
    }

    static ServiceReminders serviceEnd(ReminderOverride override) {
        return new ServiceReminders(ReminderOverride.INHERIT, ReminderOverride.INHERIT, override);
    }

    static ScheduleRule monthly(LocalDate anchor, ScheduleVariant variant) {
        return ScheduleRule.fromAnchor(anchor, ScheduleUnit.MONTHS, 1, variant);
    }

    static UUID create(PaymentServiceCatalog catalog, Person owner, PaymentServiceDraft draft, ScheduleRule rule) {
        return catalog.create(owner.id(), draft, rule).service().id();
    }
}
