package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentServiceCatalog;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the rhythm change of one payment service. */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentServiceScheduleController {

    private final PaymentServiceCatalog catalog;

    @ChangePaymentServiceScheduleOperation
    @PostMapping(
            path = PaymentPaths.SERVICE_SCHEDULE_CHANGE,
            consumes = PaymentPaths.JSON,
            produces = PaymentPaths.JSON)
    PaymentServiceResponse changeSchedule(
            @PathVariable UUID id, @Valid @RequestBody PaymentScheduleChangeRequest request, CurrentUser user) {
        var view = catalog.changeSchedule(personIdOf(user), id, request.toChange());
        return PaymentServiceResponse.from(view);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
