package dev.velma.payments;

import dev.velma.payments.domain.ReminderOverride;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.web.ApiException;
import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/** The field checks of a service draft that the catalog runs before it writes anything. */
final class ServiceDraftValidation {

    private static final String TITLE_POINTER = "/title";

    private static final String CURRENCY_POINTER = "/currency";

    private static final String URL_POINTER = "/provider/url";

    private static final String END_DATE_POINTER = "/endDate";

    private static final String REMINDERS_POINTER = "/reminders/";

    private static final String REMINDER_DAYS_SUFFIX = "/days";

    private ServiceDraftValidation() {}

    static void requireValid(PaymentServiceDraft draft, @Nullable ScheduleRule rule) {
        requireValidFields(draft);
        LocalDate end = draft.endDate();
        if (rule != null && end != null && end.isBefore(rule.anchor())) {
            throw ApiException.atField(PaymentError.PAYMENT_SERVICE_END_BEFORE_START, END_DATE_POINTER);
        }
    }

    private static void requireValidFields(PaymentServiceDraft draft) {
        if (!PaymentLimits.isValidTitle(draft.title())) {
            throw ApiException.atField(PaymentError.PAYMENT_SERVICE_TITLE_INVALID, TITLE_POINTER);
        }

        if (draft.defaultAmount() != null && draft.currency() == null) {
            throw ApiException.atField(PaymentError.PAYMENT_SERVICE_CURRENCY_REQUIRED, CURRENCY_POINTER);
        }

        String url = draft.provider().url();
        if (url != null && !ProviderUrls.isValid(url)) {
            throw ApiException.atField(PaymentError.PAYMENT_PROVIDER_URL_INVALID, URL_POINTER);
        }

        ServiceReminders reminders = draft.reminders();
        requireConsistent("dueSoon", reminders.dueSoon());
        requireConsistent("missingInvoice", reminders.missingInvoice());
        requireConsistent("serviceEnd", reminders.serviceEnd());
        if (!draft.autoRenew() && draft.endDate() == null) {
            throw ApiException.atField(PaymentError.PAYMENT_SERVICE_END_DATE_REQUIRED, END_DATE_POINTER);
        }
    }

    private static void requireConsistent(String kind, ReminderOverride override) {
        if (!override.isConsistent()) {
            throw ApiException.atField(
                    PaymentError.PAYMENT_REMINDER_OVERRIDE_INVALID, REMINDERS_POINTER + kind + REMINDER_DAYS_SUFFIX);
        }
    }
}
