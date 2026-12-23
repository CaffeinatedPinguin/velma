package dev.velma.payments.web;

import dev.velma.payments.domain.AmountTotal;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;

/** A sum that keeps unknown amounts apart: an unknown amount is counted, never added as 0. */
record PaymentAmountTotalBody(
        @Schema(description = "The sum of the known amounts", requiredMode = Schema.RequiredMode.REQUIRED)
        BigDecimal known,

        @Schema(
                description = "How many known amounts the sum holds; 0 together with unknownCount 0 means no data",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int knownCount,

        @Schema(description = "How many amounts were unknown", requiredMode = Schema.RequiredMode.REQUIRED)
        int unknownCount,

        @Schema(description = "Whether the sum misses unknown amounts", requiredMode = Schema.RequiredMode.REQUIRED)
        boolean incomplete,

        @Schema(
                description = "Whether anything, known or unknown, was counted",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean hasData) {

    static PaymentAmountTotalBody from(AmountTotal total) {
        return new PaymentAmountTotalBody(
                total.known(), total.knownCount(), total.unknownCount(), total.incomplete(), total.hasData());
    }
}
