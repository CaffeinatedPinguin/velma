package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentServiceCatalog;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the renewal of one payment service. */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentServiceRenewalController {

    private final PaymentServiceCatalog catalog;

    @RenewPaymentServiceOperation
    @PostMapping(path = PaymentPaths.SERVICE_RENEWAL, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    ResponseEntity<PaymentServiceResponse> renewService(
            @PathVariable UUID id, @Valid @RequestBody NewPaymentServiceRequest request, CurrentUser user) {
        var draft = request.toDraft();
        var rule = request.toRule();
        var view = catalog.renew(personIdOf(user), id, draft, rule);
        UUID serviceId = view.service().id();
        var location = PaymentPaths.serviceLocationOf(serviceId);

        return ResponseEntity.created(location).body(PaymentServiceResponse.from(view));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
