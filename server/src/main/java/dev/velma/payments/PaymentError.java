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
            HttpStatus.CONFLICT, "The payment method is in the settlement history; its card identity is fixed."),
    PAYMENT_METHOD_RETIRED(HttpStatus.BAD_REQUEST, "A retired payment method cannot be chosen."),
    PAYMENT_METHOD_SINGLE_USE_SPENT(HttpStatus.CONFLICT, "The single-use card was already used by another payment."),
    PAYMENT_METHOD_SINGLE_USE_DEFAULT(
            HttpStatus.BAD_REQUEST, "A method that is the default of a service cannot become a single-use card."),
    PAYMENT_SERVICE_NOT_FOUND(HttpStatus.NOT_FOUND, "The payment service was not found."),
    PAYMENT_SERVICE_TITLE_INVALID(HttpStatus.BAD_REQUEST, "The payment service title is invalid."),
    PAYMENT_SERVICE_CURRENCY_REQUIRED(HttpStatus.BAD_REQUEST, "A default amount needs a currency."),
    PAYMENT_PROVIDER_URL_INVALID(
            HttpStatus.BAD_REQUEST, "The provider address must be an absolute http or https address with a host."),
    PAYMENT_SERVICE_END_DATE_REQUIRED(
            HttpStatus.BAD_REQUEST, "Cancelling the renewal at the provider needs the date the access ends."),
    PAYMENT_SERVICE_END_BEFORE_START(HttpStatus.BAD_REQUEST, "The end date is before the start of the schedule."),
    PAYMENT_SERVICE_METHOD_RETIRED(HttpStatus.BAD_REQUEST, "A retired payment method cannot be a service default."),
    PAYMENT_SERVICE_METHOD_SINGLE_USE(
            HttpStatus.BAD_REQUEST, "A single-use card cannot be the default method of a service."),
    PAYMENT_DATE_OUT_OF_RANGE(HttpStatus.BAD_REQUEST, "The date is outside the supported years."),
    PAYMENT_SCHEDULE_TOO_LONG(
            HttpStatus.BAD_REQUEST, "The schedule would generate more periods than the configured limit."),
    SCHEDULE_CHANGE_NOT_ALLOWED(
            HttpStatus.CONFLICT, "A new rhythm may start only at the first period that is not generated yet."),
    PAYMENT_SERVICE_ALREADY_RENEWED(HttpStatus.CONFLICT, "The payment service was already renewed."),
    PAYMENT_SERVICE_HAS_RENEWAL(HttpStatus.CONFLICT, "A payment service with a newer renewal cannot be deleted."),
    PAYMENT_SERVICE_END_LOCKED(
            HttpStatus.CONFLICT, "The end date of a renewed service is the start of its renewal and cannot change."),
    PAYMENT_RENEWAL_ANCHOR_INVALID(
            HttpStatus.BAD_REQUEST, "The renewal must start after the start of the renewed service."),
    PAYMENT_RENEWAL_CONFLICTS_WITH_HISTORY(
            HttpStatus.CONFLICT, "The renewed service already has settled payments on or after the renewal date."),
    OCCURRENCE_NOT_FOUND(HttpStatus.NOT_FOUND, "The payment was not found."),
    OCCURRENCE_ALREADY_SETTLED(
            HttpStatus.CONFLICT, "The payment is already paid or skipped; reopen it before settling again."),
    OCCURRENCE_CHANGED(HttpStatus.CONFLICT, "The payment changed while it was being settled; try again."),
    OCCURRENCE_NOT_SETTLED(HttpStatus.CONFLICT, "Only a paid or skipped payment can be reopened."),
    OCCURRENCE_NOT_ONE_OFF(HttpStatus.CONFLICT, "Only a one-off payment can be deleted."),
    OCCURRENCE_TITLE_INVALID(HttpStatus.BAD_REQUEST, "The payment title is invalid."),
    OCCURRENCE_TARGET_NOT_ALLOWED(
            HttpStatus.BAD_REQUEST, "A payment can be settled only as paid manually or as skipped."),
    OCCURRENCE_AMOUNT_REQUIRED(HttpStatus.BAD_REQUEST, "A paid payment needs an amount; zero is allowed."),
    OCCURRENCE_AMOUNT_INVALID(HttpStatus.BAD_REQUEST, "The amount must be at least 0 with at most two decimal places."),
    OCCURRENCE_CURRENCY_REQUIRED(HttpStatus.BAD_REQUEST, "The payment needs a currency."),
    REMINDER_DATE_IN_PAST(HttpStatus.BAD_REQUEST, "The reminder date cannot be before today."),
    OCCURRENCE_MOMENT_OUT_OF_RANGE(HttpStatus.BAD_REQUEST, "The moment of payment is outside the supported years.");

    private final HttpStatus status;

    private final String detail;

    /** The exception the payments module throws for this rejection. */
    public ApiException exception() {
        return new ApiException(this);
    }
}
