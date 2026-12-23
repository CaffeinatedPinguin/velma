package dev.velma.payments.internal;

import dev.velma.payments.PaymentError;
import dev.velma.payments.domain.SettleViolation;
import dev.velma.web.ApiException;

/** Maps the violation of a settlement to the error the API answers. */
final class SettleRejections {

    private static final String AMOUNT_POINTER = "/amount";

    private static final String CURRENCY_POINTER = "/currency";

    private static final String STATUS_POINTER = "/status";

    private SettleRejections() {}

    static ApiException of(SettleViolation violation) {
        return switch (violation) {
            case TARGET_NOT_ALLOWED -> ApiException.atField(PaymentError.OCCURRENCE_TARGET_NOT_ALLOWED, STATUS_POINTER);
            case AMOUNT_REQUIRED -> ApiException.atField(PaymentError.OCCURRENCE_AMOUNT_REQUIRED, AMOUNT_POINTER);
            case AMOUNT_INVALID -> ApiException.atField(PaymentError.OCCURRENCE_AMOUNT_INVALID, AMOUNT_POINTER);
            case CURRENCY_REQUIRED -> ApiException.atField(PaymentError.OCCURRENCE_CURRENCY_REQUIRED, CURRENCY_POINTER);
            case ALREADY_SETTLED -> PaymentError.OCCURRENCE_ALREADY_SETTLED.exception();
        };
    }
}
