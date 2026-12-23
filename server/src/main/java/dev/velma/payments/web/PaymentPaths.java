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

    static final String SERVICES = ApiPaths.PREFIX + "/payments/services";

    static final String SERVICE = SERVICES + "/{id}";

    static final String SERVICE_SCHEDULE_CHANGE = SERVICE + "/schedule-change";

    static final String SERVICE_RENEWAL = SERVICE + "/renewal";

    static final String SERVICE_OCCURRENCES = SERVICE + "/occurrences";

    static final String SERVICE_ATTACHMENTS = SERVICE + "/attachments";

    static final String SERVICE_ATTACHMENT = SERVICE_ATTACHMENTS + "/{fileId}";

    static final String DASHBOARD = ApiPaths.PREFIX + "/payments/dashboard";

    static final String STATISTICS = ApiPaths.PREFIX + "/payments/statistics";

    static final String OCCURRENCES = ApiPaths.PREFIX + "/payments/occurrences";

    static final String OCCURRENCE = OCCURRENCES + "/{id}";

    static final String OCCURRENCE_SETTLEMENT = OCCURRENCE + "/settle";

    static final String OCCURRENCE_REOPENING = OCCURRENCE + "/reopen";

    static final String OCCURRENCE_ATTACHMENTS = OCCURRENCE + "/attachments";

    static final String OCCURRENCE_ATTACHMENT = OCCURRENCE_ATTACHMENTS + "/{fileId}";

    static final String OCCURRENCE_REMINDER = OCCURRENCE + "/reminder";

    static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    private PaymentPaths() {}

    static URI locationOf(UUID id) {
        return URI.create(METHODS + "/" + id);
    }

    static URI occurrenceLocationOf(UUID id) {
        return URI.create(OCCURRENCES + "/" + id);
    }

    static URI serviceLocationOf(UUID id) {
        return URI.create(SERVICES + "/" + id);
    }
}
