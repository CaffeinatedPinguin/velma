package dev.velma.payments;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.payments.domain.OccurrenceClassifier;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.payments.internal.PaymentServiceStore;
import dev.velma.payments.internal.PaymentServiceViews;
import dev.velma.payments.internal.PersonMaterializer;
import dev.velma.payments.internal.ServiceRenewal;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

/**
 * The public services of one person: the subscriptions and bills with their rhythm, and the history of
 * their occurrences. "Today" is always the day in the zone of the person, read from the {@link Clock}.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentServiceCatalog {

    private final PaymentServiceStore store;

    private final PaymentServiceViews views;

    private final PersonMaterializer materializer;

    private final ProfileService profiles;

    private final Clock clock;

    /** One page of the person's services by state, with the data a list shows, in a constant number of queries. */
    public PageResponse<PaymentServiceView> list(PersonId person, ServiceFilter filter, PageQuery query) {
        LocalDate today = today(person);
        var page = store.page(person, filter, today, query);
        List<PaymentServiceView> items = views.of(person, page.getContent(), today);
        log.debug(
                "Listed {} of {} payment services of person {}.",
                items.size(),
                page.getTotalElements(),
                person.value());

        return new PageResponse<>(
                items, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    /** The service of the person with its neighbours in the renewal chain, or a not-found error. */
    public PaymentServiceView get(PersonId person, UUID id) {
        PaymentService service = store.find(person, id).orElseThrow(() -> {
            log.debug("Payment service {} of person {} does not exist.", id, person.value());
            return PaymentError.PAYMENT_SERVICE_NOT_FOUND.exception();
        });

        return viewOf(person, service);
    }

    /** Creates a service. Its occurrences are generated when its history is read. */
    public PaymentServiceView create(PersonId person, PaymentServiceDraft draft, ScheduleRule rule) {
        ServiceDraftValidation.requireValid(draft, rule);
        LocalDate today = today(person);
        var created = store.create(person, draft, rule, today);
        log.info("Created payment service {} of person {}.", created.id(), person.value());

        return viewOf(person, created);
    }

    /** Replaces the fields of the service; the rhythm stays. */
    public PaymentServiceView update(PersonId person, UUID id, PaymentServiceDraft draft) {
        ServiceDraftValidation.requireValid(draft, null);
        PaymentService updated = store.update(person, id, draft);
        log.info("Updated payment service {} of person {}.", id, person.value());

        return viewOf(person, updated);
    }

    /** Deletes the service with its occurrences; a service that has a renewal cannot be deleted. */
    public void delete(PersonId person, UUID id) {
        store.delete(person, id);
        log.info("Deleted payment service {} of person {}.", id, person.value());
    }

    /** Starts a new rhythm at the first period that is not generated yet; any other date is a conflict. */
    public PaymentServiceView changeSchedule(PersonId person, UUID id, ScheduleChange change) {
        LocalDate today = today(person);
        var changed = store.changeSchedule(person, id, change, today);
        log.info("Changed the rhythm of payment service {} of person {}.", id, person.value());

        return viewOf(person, changed);
    }

    /** Renews the service with a new, linked one; the old one ends on the anchor of the new one. */
    public PaymentServiceView renew(PersonId person, UUID id, PaymentServiceDraft draft, ScheduleRule rule) {
        ServiceDraftValidation.requireValid(draft, rule);
        ServiceRenewal renewal = new ServiceRenewal(draft, rule, today(person));
        PaymentService renewed = store.renew(person, id, renewal);
        log.info("Renewed payment service {} of person {} as {}.", id, person.value(), renewed.id());

        return viewOf(person, renewed);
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
        return materializer.materializeAll(person, today(person));
    }

    /** The history of a service, newest first, after the periods that have come are generated. */
    public PageResponse<PaymentOccurrenceView> history(PersonId person, UUID id, PageQuery query) {
        LocalDate today = today(person);
        materializer.materialize(person, id, today);
        var pageable = PageRequest.of(query.pageNumber(), query.pageSize());
        var page = store.history(person, id, pageable);
        log.debug(
                "Read {} of {} payments in the history of service {}.",
                page.getNumberOfElements(),
                page.getTotalElements(),
                id);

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
}
