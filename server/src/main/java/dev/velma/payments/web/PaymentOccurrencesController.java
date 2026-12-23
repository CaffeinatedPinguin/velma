package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.OccurrenceService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * The HTTP adapter of the payments of the authenticated person: one-off and additional payments, the
 * details, the correction and every manual change of state. Automatic settling has no endpoint.
 */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentOccurrencesController {

    private final OccurrenceService occurrences;

    @CreatePaymentOccurrenceOperation
    @PostMapping(path = PaymentPaths.OCCURRENCES, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    ResponseEntity<PaymentOccurrenceResponse> createOneOff(
            @Valid @RequestBody NewOneOffPaymentRequest request, CurrentUser user) {
        var details = occurrences.createOneOff(personIdOf(user), request.toDraft(), request.tags());
        return created(details.occurrence().id(), PaymentOccurrenceResponse.from(details));
    }

    @CreatePaymentServiceOccurrenceOperation
    @PostMapping(path = PaymentPaths.SERVICE_OCCURRENCES, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    ResponseEntity<PaymentOccurrenceResponse> createAdditional(
            @PathVariable UUID id, @Valid @RequestBody NewServicePaymentRequest request, CurrentUser user) {
        var details = occurrences.createAdditional(personIdOf(user), id, request.toDraft());
        return created(details.occurrence().id(), PaymentOccurrenceResponse.from(details));
    }

    @GetPaymentOccurrenceOperation
    @GetMapping(path = PaymentPaths.OCCURRENCE, produces = PaymentPaths.JSON)
    PaymentOccurrenceResponse getOccurrence(@PathVariable UUID id, CurrentUser user) {
        return PaymentOccurrenceResponse.from(occurrences.get(personIdOf(user), id));
    }

    @CorrectPaymentOccurrenceOperation
    @PutMapping(path = PaymentPaths.OCCURRENCE, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    PaymentOccurrenceResponse correctOccurrence(
            @PathVariable UUID id, @Valid @RequestBody CorrectPaymentRequest request, CurrentUser user) {
        return PaymentOccurrenceResponse.from(occurrences.correct(personIdOf(user), id, request.toCorrection()));
    }

    @DeletePaymentOccurrenceOperation
    @DeleteMapping(path = PaymentPaths.OCCURRENCE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteOccurrence(@PathVariable UUID id, CurrentUser user) {
        occurrences.delete(personIdOf(user), id);
    }

    @SettlePaymentOccurrenceOperation
    @PostMapping(path = PaymentPaths.OCCURRENCE_SETTLEMENT, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    PaymentOccurrenceResponse settleOccurrence(
            @PathVariable UUID id, @Valid @RequestBody SettlePaymentRequest request, CurrentUser user) {
        return PaymentOccurrenceResponse.from(occurrences.settle(personIdOf(user), id, request.toCommand()));
    }

    @ReopenPaymentOccurrenceOperation
    @PostMapping(path = PaymentPaths.OCCURRENCE_REOPENING, produces = PaymentPaths.JSON)
    PaymentOccurrenceResponse reopenOccurrence(@PathVariable UUID id, CurrentUser user) {
        return PaymentOccurrenceResponse.from(occurrences.reopen(personIdOf(user), id));
    }

    @RemindPaymentOccurrenceOperation
    @PutMapping(path = PaymentPaths.OCCURRENCE_REMINDER, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    PaymentOccurrenceResponse remindLater(
            @PathVariable UUID id, @Valid @RequestBody RemindPaymentRequest request, CurrentUser user) {
        return PaymentOccurrenceResponse.from(occurrences.remindLater(personIdOf(user), id, request.date()));
    }

    @CancelPaymentOccurrenceReminderOperation
    @DeleteMapping(path = PaymentPaths.OCCURRENCE_REMINDER, produces = PaymentPaths.JSON)
    PaymentOccurrenceResponse cancelReminder(@PathVariable UUID id, CurrentUser user) {
        return PaymentOccurrenceResponse.from(occurrences.cancelReminder(personIdOf(user), id));
    }

    private static ResponseEntity<PaymentOccurrenceResponse> created(UUID id, PaymentOccurrenceResponse body) {
        return ResponseEntity.created(PaymentPaths.occurrenceLocationOf(id)).body(body);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
