package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.OccurrenceService;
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

/**
 * The HTTP adapter of one payment of the authenticated person: the details, the correction and the deletion.
 * Creating and settling have their own adapters; automatic settling has no endpoint.
 */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentOccurrencesController {

    private final OccurrenceService occurrences;

    @GetPaymentOccurrenceOperation
    @GetMapping(path = PaymentPaths.OCCURRENCE, produces = PaymentPaths.JSON)
    PaymentOccurrenceResponse getOccurrence(@PathVariable UUID id, CurrentUser user) {
        var details = occurrences.get(personIdOf(user), id);
        return PaymentOccurrenceResponse.from(details);
    }

    @CorrectPaymentOccurrenceOperation
    @PutMapping(path = PaymentPaths.OCCURRENCE, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    PaymentOccurrenceResponse correctOccurrence(
            @PathVariable UUID id, @Valid @RequestBody CorrectPaymentRequest request, CurrentUser user) {
        var correction = request.toCorrection();
        var details = occurrences.correct(personIdOf(user), id, correction);

        return PaymentOccurrenceResponse.from(details);
    }

    @DeletePaymentOccurrenceOperation
    @DeleteMapping(path = PaymentPaths.OCCURRENCE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteOccurrence(@PathVariable UUID id, CurrentUser user) {
        occurrences.delete(personIdOf(user), id);
    }

    @RemindPaymentOccurrenceOperation
    @PutMapping(path = PaymentPaths.OCCURRENCE_REMINDER, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    PaymentOccurrenceResponse remindLater(
            @PathVariable UUID id, @Valid @RequestBody RemindPaymentRequest request, CurrentUser user) {
        PersonId person = personIdOf(user);
        var reminded = occurrences.remindLater(person, id, request.date());

        return PaymentOccurrenceResponse.from(reminded);
    }

    @CancelPaymentOccurrenceReminderOperation
    @DeleteMapping(path = PaymentPaths.OCCURRENCE_REMINDER, produces = PaymentPaths.JSON)
    PaymentOccurrenceResponse cancelReminder(@PathVariable UUID id, CurrentUser user) {
        PersonId person = personIdOf(user);
        return PaymentOccurrenceResponse.from(occurrences.cancelReminder(person, id));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
