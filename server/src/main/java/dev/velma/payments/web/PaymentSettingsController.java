package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentSettingsService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the payment reminder settings; it always uses the authenticated person. */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentSettingsController {

    private final PaymentSettingsService settings;

    @GetPaymentSettingsOperation
    @GetMapping(path = PaymentPaths.SETTINGS, produces = PaymentPaths.JSON)
    PaymentSettingsResponse getSettings(CurrentUser user) {
        var current = settings.get(personIdOf(user));
        return PaymentSettingsResponse.from(current);
    }

    @UpdatePaymentSettingsOperation
    @PutMapping(path = PaymentPaths.SETTINGS, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    PaymentSettingsResponse updateSettings(@Valid @RequestBody PaymentSettingsRequest request, CurrentUser user) {
        var saved = settings.save(personIdOf(user), request.toSettings());
        return PaymentSettingsResponse.from(saved);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
