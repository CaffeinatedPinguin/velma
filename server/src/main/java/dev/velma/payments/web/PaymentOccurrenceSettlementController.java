package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.OccurrenceService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the manual change of state of a payment: settling and reopening. */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentOccurrenceSettlementController {

    private final OccurrenceService occurrences;

    @SettlePaymentOccurrenceOperation
    @PostMapping(path = PaymentPaths.OCCURRENCE_SETTLEMENT, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    PaymentOccurrenceResponse settleOccurrence(
            @PathVariable UUID id, @Valid @RequestBody SettlePaymentRequest request, CurrentUser user) {
        var command = request.toCommand();
        var details = occurrences.settle(personIdOf(user), id, command);

        return PaymentOccurrenceResponse.from(details);
    }

    @ReopenPaymentOccurrenceOperation
    @PostMapping(path = PaymentPaths.OCCURRENCE_REOPENING, produces = PaymentPaths.JSON)
    PaymentOccurrenceResponse reopenOccurrence(@PathVariable UUID id, CurrentUser user) {
        var details = occurrences.reopen(personIdOf(user), id);
        return PaymentOccurrenceResponse.from(details);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
