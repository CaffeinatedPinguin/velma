package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentServiceCatalog;
import dev.velma.payments.ServiceFilter;
import dev.velma.web.CurrentUser;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the payment service collection; every operation uses the authenticated person. */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentServicesController {

    private final PaymentServiceCatalog catalog;

    @GetPaymentServicesOperation
    @GetMapping(path = PaymentPaths.SERVICES, produces = PaymentPaths.JSON)
    PageResponse<PaymentServiceItemResponse> listServices(
            @RequestParam(defaultValue = "ACTIVE") ServiceFilter state, @Valid PageQuery query, CurrentUser user) {
        var page = catalog.list(personIdOf(user), state, query);
        var items = page.items().stream().map(PaymentServiceItemResponse::from).toList();

        return new PageResponse<>(items, page.page(), page.size(), page.totalElements(), page.totalPages());
    }

    @CreatePaymentServiceOperation
    @PostMapping(path = PaymentPaths.SERVICES, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    ResponseEntity<PaymentServiceResponse> createService(
            @Valid @RequestBody NewPaymentServiceRequest request, CurrentUser user) {
        var view = catalog.create(personIdOf(user), request.toDraft(), request.toRule());
        UUID id = view.service().id();
        var location = PaymentPaths.serviceLocationOf(id);

        return ResponseEntity.created(location).body(PaymentServiceResponse.from(view));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
