package dev.velma.payments;

import dev.velma.web.ApiException;
import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** The rejections of the payments module; every code is part of the public contract. */
@Getter
@RequiredArgsConstructor
public enum PaymentError implements ErrorCode {
    PAYMENT_METHOD_NOT_FOUND(HttpStatus.NOT_FOUND, "The payment method was not found."),
    PAYMENT_METHOD_NAME_INVALID(HttpStatus.BAD_REQUEST, "The payment method name is invalid."),
    PAYMENT_METHOD_FIELD_NOT_ALLOWED(
            HttpStatus.BAD_REQUEST, "The field does not belong to this kind of payment method."),
    PAYMENT_METHOD_EXPIRY_INCOMPLETE(HttpStatus.BAD_REQUEST, "The card expiry needs both the month and the year."),
    PAYMENT_REMINDER_OVERRIDE_INVALID(HttpStatus.BAD_REQUEST, "The reminder mode and the number of days do not agree."),
    PAYMENT_METHOD_IN_USE(
            HttpStatus.CONFLICT, "The payment method is in the settlement history; its card identity is fixed.");

    private final HttpStatus status;

    private final String detail;

    /** The exception the payments module throws for this rejection. */
    public ApiException exception() {
        return new ApiException(this);
    }
}
