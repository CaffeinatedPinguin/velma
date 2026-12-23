package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentServiceCatalog;
import dev.velma.web.CurrentUser;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the history of one payment service. */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentServiceOccurrencesController {

    private final PaymentServiceCatalog catalog;

    @GetPaymentServiceOccurrencesOperation
    @GetMapping(path = PaymentPaths.SERVICE_OCCURRENCES, produces = PaymentPaths.JSON)
    PageResponse<PaymentServiceOccurrenceResponse> history(
            @PathVariable UUID id, @Valid PageQuery query, CurrentUser user) {
        var page = catalog.history(personIdOf(user), id, query);
        var items = page.items().stream()
                .map(PaymentServiceOccurrenceResponse::from)
                .toList();

        return new PageResponse<>(items, page.page(), page.size(), page.totalElements(), page.totalPages());
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
