package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.OccurrenceService;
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

/** The HTTP adapter of adding a payment: a one-off payment or an additional payment of a service. */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentOccurrenceCreationController {

    private final OccurrenceService occurrences;

    @CreatePaymentOccurrenceOperation
    @PostMapping(path = PaymentPaths.OCCURRENCES, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    ResponseEntity<PaymentOccurrenceResponse> createOneOff(
            @Valid @RequestBody NewOneOffPaymentRequest request, CurrentUser user) {
        var details = occurrences.createOneOff(personIdOf(user), request.toDraft(), request.tags());
        return created(PaymentOccurrenceResponse.from(details));
    }

    @CreatePaymentServiceOccurrenceOperation
    @PostMapping(path = PaymentPaths.SERVICE_OCCURRENCES, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    ResponseEntity<PaymentOccurrenceResponse> createAdditional(
            @PathVariable UUID id, @Valid @RequestBody NewServicePaymentRequest request, CurrentUser user) {
        var details = occurrences.createAdditional(personIdOf(user), id, request.toDraft());
        return created(PaymentOccurrenceResponse.from(details));
    }

    private static ResponseEntity<PaymentOccurrenceResponse> created(PaymentOccurrenceResponse body) {
        var location = PaymentPaths.occurrenceLocationOf(body.id());
        return ResponseEntity.created(location).body(body);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
