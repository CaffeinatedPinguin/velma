package dev.velma.payments.web;

import dev.velma.payments.PaymentServiceDraft;
import dev.velma.payments.ProviderDetails;
import dev.velma.payments.ServiceType;
import dev.velma.payments.SettleMode;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The fields every service body carries; the create, renewal and update bodies read them the same way. */
interface PaymentServiceFields {

    String END_DATE_POINTER = "/endDate";

    ServiceType type();

    String title();

    @Nullable
    String description();

    @Nullable
    List<UUID> tagIds();

    @Nullable
    UUID defaultMethodId();

    @Nullable
    BigDecimal defaultAmount();

    @Nullable
    String currency();

    @Nullable
    SettleMode settleMode();

    @Nullable
    Boolean autoRenew();

    @Nullable
    LocalDate endDate();

    @Nullable
    ProviderBody provider();

    @Nullable
    ServiceRemindersBody reminders();

    /** The draft of the body: omitted lists and objects are empty, the mode is manual and the renewal is on. */
    default PaymentServiceDraft toDraft() {
        LocalDate end = endDate();
        if (end != null) {
            ScheduleBody.requireSupportedYear(end, END_DATE_POINTER);
        }

        ProviderBody provider = provider();
        List<UUID> tagIds = tagIds();
        SettleMode settleMode = settleMode();
        Boolean autoRenew = autoRenew();
        var reminders = ServiceRemindersBody.toReminders(reminders());

        return new PaymentServiceDraft(
                type(),
                title(),
                description(),
                tagIds == null ? List.of() : tagIds,
                defaultMethodId(),
                defaultAmount(),
                currency(),
                settleMode == null ? SettleMode.MANUAL : settleMode,
                autoRenew == null || autoRenew,
                end,
                provider == null ? ProviderDetails.EMPTY : provider.toDetails(),
                reminders);
    }
}
