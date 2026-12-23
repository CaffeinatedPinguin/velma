package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.web.ApiException;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Loads the service of the owner or answers PAYMENT_SERVICE_NOT_FOUND; another person's service is
 * "not found" too. A service has no archived state, so there is no active variant.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class PaymentServiceLoader {

    private final PaymentServiceRepository services;

    /** The service of the owner under its row lock, or PAYMENT_SERVICE_NOT_FOUND. */
    PaymentServiceEntity locked(PersonId owner, UUID id) {
        return services.findLockedByIdAndPersonId(id, owner.value()).orElseThrow(() -> missing(owner, id));
    }

    /** The service of the owner without a lock, or PAYMENT_SERVICE_NOT_FOUND. */
    PaymentServiceEntity visible(PersonId owner, UUID id) {
        return services.findByIdAndPersonId(id, owner.value()).orElseThrow(() -> missing(owner, id));
    }

    private static ApiException missing(PersonId owner, UUID id) {
        log.debug("Payment service {} of person {} does not exist.", id, owner.value());
        return PaymentError.PAYMENT_SERVICE_NOT_FOUND.exception();
    }
}
