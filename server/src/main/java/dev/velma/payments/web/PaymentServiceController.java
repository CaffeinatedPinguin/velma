package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentServiceCatalog;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of one payment service of the authenticated person. */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentServiceController {

    private final PaymentServiceCatalog catalog;

    @GetPaymentServiceOperation
    @GetMapping(path = PaymentPaths.SERVICE, produces = PaymentPaths.JSON)
    PaymentServiceResponse getService(@PathVariable UUID id, CurrentUser user) {
        var view = catalog.get(personIdOf(user), id);
        return PaymentServiceResponse.from(view);
    }

    @UpdatePaymentServiceOperation
    @PutMapping(path = PaymentPaths.SERVICE, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    PaymentServiceResponse updateService(
            @PathVariable UUID id, @Valid @RequestBody PaymentServiceReplaceRequest request, CurrentUser user) {
        var draft = request.toDraft();
        var view = catalog.update(personIdOf(user), id, draft);

        return PaymentServiceResponse.from(view);
    }

    @DeletePaymentServiceOperation
    @DeleteMapping(path = PaymentPaths.SERVICE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteService(@PathVariable UUID id, CurrentUser user) {
        catalog.delete(personIdOf(user), id);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
