package dev.velma.payments;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.payments.domain.OccurrenceClassifier;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.payments.internal.Materializer;
import dev.velma.payments.internal.PaymentServiceStore;
import dev.velma.payments.internal.PaymentServiceViews;
import dev.velma.payments.internal.PersonMaterializer;
import dev.velma.payments.internal.ServiceRenewal;
import dev.velma.web.ApiException;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

/**
 * The public services of one person: the subscriptions and bills with their rhythm, and the history of
 * their occurrences. "Today" is always the day in the zone of the person, read from the {@link Clock}.
 */
@Service
@RequiredArgsConstructor
public class PaymentServiceCatalog {

    private static final String TITLE_POINTER = "/title";

    private static final String CURRENCY_POINTER = "/currency";

    private static final String URL_POINTER = "/provider/url";

    private static final String END_DATE_POINTER = "/endDate";

    private static final String REMINDERS_POINTER = "/reminders/";

    private static final String REMINDER_DAYS_SUFFIX = "/days";

    private final PaymentServiceStore store;

    private final PaymentServiceViews views;

    private final Materializer materializer;

    private final PersonMaterializer personMaterializer;

    private final ProfileService profiles;

    private final Clock clock;

    /** One page of the person's services by state, with the data a list shows, in a constant number of queries. */
    public PageResponse<PaymentServiceView> list(PersonId person, ServiceFilter filter, PageQuery query) {
        LocalDate today = today(person);
        Page<PaymentService> page = store.page(person, filter, today, query);
        List<PaymentServiceView> items = views.of(person, page.getContent(), today);
        return new PageResponse<>(
                items, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    /** The service of the person with its neighbours in the renewal chain, or a not-found error. */
    public PaymentServiceView get(PersonId person, UUID id) {
        PaymentService service = store.find(person, id).orElseThrow(PaymentError.PAYMENT_SERVICE_NOT_FOUND::exception);
        return viewOf(person, service);
    }

    /** Creates a service. Its occurrences are generated when its history is read. */
    public PaymentServiceView create(PersonId person, PaymentServiceDraft draft, ScheduleRule rule) {
        requireValid(draft, rule);
        return viewOf(person, store.create(person, draft, rule, today(person)));
    }

    /** Replaces the fields of the service; the rhythm stays. */
    public PaymentServiceView update(PersonId person, UUID id, PaymentServiceDraft draft) {
        requireValid(draft, null);
        return viewOf(person, store.update(person, id, draft));
    }

    /** Deletes the service with its occurrences; a service that has a renewal cannot be deleted. */
    public void delete(PersonId person, UUID id) {
        store.delete(person, id);
    }

    /** Starts a new rhythm at the first period that is not generated yet; any other date is a conflict. */
    public PaymentServiceView changeSchedule(PersonId person, UUID id, ScheduleChange change) {
        return viewOf(person, store.changeSchedule(person, id, change, today(person)));
    }

    /** Renews the service with a new, linked one; the old one ends on the anchor of the new one. */
    public PaymentServiceView renew(PersonId person, UUID id, PaymentServiceDraft draft, ScheduleRule rule) {
        requireValid(draft, rule);
        return viewOf(person, store.renew(person, id, new ServiceRenewal(draft, rule, today(person))));
    }

    /**
     * Generates the occurrences of the periods the service has reached, each exactly once, and returns
     * how many were created. Other modules call this before they read occurrences.
     */
    public int materialize(PersonId person, UUID id) {
        return materializer.materialize(person, id, today(person));
    }

    /**
     * Generates the missing reached periods of every service of the person, each exactly once, and returns
     * how many occurrences were created. One read finds the services that miss a period; only those are
     * locked, so a call with nothing to do locks nothing. The dashboard and the hourly task call it.
     */
    public int materializeAll(PersonId person) {
        return personMaterializer.materializeAll(person, today(person));
    }

    /** The history of a service, newest first, after the periods that have come are generated. */
    public PageResponse<PaymentOccurrenceView> history(PersonId person, UUID id, PageQuery query) {
        LocalDate today = today(person);
        materializer.materialize(person, id, today);
        var pageable = PageRequest.of(query.pageNumber(), query.pageSize());
        Page<PaymentOccurrence> page = store.history(person, id, pageable);
        List<PaymentOccurrenceView> items = page.getContent().stream()
                .map(occurrence -> new PaymentOccurrenceView(occurrence, isOverdue(occurrence, today)))
                .toList();
        return new PageResponse<>(
                items, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    private PaymentServiceView viewOf(PersonId person, PaymentService service) {
        return views.of(person, List.of(service), today(person)).getFirst();
    }

    private LocalDate today(PersonId person) {
        return clock.instant().atZone(profiles.effectiveZone(person)).toLocalDate();
    }

    private static boolean isOverdue(PaymentOccurrence occurrence, LocalDate today) {
        return OccurrenceClassifier.isOverdue(occurrence.status(), occurrence.dueDate(), today);
    }

    private static void requireValid(PaymentServiceDraft draft, @Nullable ScheduleRule rule) {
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
        requireConsistent("dueSoon", draft.reminders().dueSoon());
        requireConsistent("missingInvoice", draft.reminders().missingInvoice());
        requireConsistent("serviceEnd", draft.reminders().serviceEnd());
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
