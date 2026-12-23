package dev.velma.payments.web;

import dev.velma.payments.ServiceLink;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;

/** A link to the previous or the next service of a renewal chain. */
record ServiceLinkBody(
        @Schema(description = "The service id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(description = "The service title", requiredMode = Schema.RequiredMode.REQUIRED)
        String title) {

    static ServiceLinkBody from(ServiceLink link) {
        return new ServiceLinkBody(link.id(), link.title());
    }
}
