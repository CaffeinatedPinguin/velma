package dev.velma.payments.web;

import dev.velma.web.ApiPaths;
import java.net.URI;
import java.util.UUID;
import org.springframework.http.MediaType;

/** The paths, the JSON media type and the created-method location of the payments API. */
final class PaymentPaths {

    static final String METHODS = ApiPaths.PREFIX + "/payment-methods";

    static final String METHOD = METHODS + "/{id}";

    static final String SETTINGS = ApiPaths.PREFIX + "/payments/settings";

    static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    private PaymentPaths() {}

    static URI locationOf(UUID id) {
        return URI.create(METHODS + "/" + id);
    }
}
