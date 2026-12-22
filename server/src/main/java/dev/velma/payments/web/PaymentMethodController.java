package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentMethodService;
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

/** The HTTP adapter of one payment method of the authenticated person. */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentMethodController {

    private final PaymentMethodService methods;

    @GetPaymentMethodOperation
    @GetMapping(path = PaymentPaths.METHOD, produces = PaymentPaths.JSON)
    PaymentMethodResponse getMethod(@PathVariable UUID id, CurrentUser user) {
        var method = methods.get(personIdOf(user), id);
        return PaymentMethodResponse.from(method);
    }

    @UpdatePaymentMethodOperation
    @PutMapping(path = PaymentPaths.METHOD, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    PaymentMethodResponse updateMethod(
            @PathVariable UUID id, @Valid @RequestBody PaymentMethodRequest request, CurrentUser user) {
        var method = methods.update(personIdOf(user), id, request.toDraft());
        return PaymentMethodResponse.from(method);
    }

    @DeletePaymentMethodOperation
    @DeleteMapping(path = PaymentPaths.METHOD)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteMethod(@PathVariable UUID id, CurrentUser user) {
        methods.delete(personIdOf(user), id);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
