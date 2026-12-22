package dev.velma.payments.domain;

import java.time.LocalDate;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** The rules of settling an occurrence by hand and by the background task. */
public final class SettlePolicy {

    private SettlePolicy() {}

    /**
     * Checks a manual settlement. The request is validated first (the 400 problems, in the order of
     * {@link SettleViolation}), then the state of the row (the 409): only {@code PAID_MANUAL} and
     * {@code SKIPPED} are targets. {@code PAID_MANUAL} needs an amount of at least 0, where 0 is valid,
     * and a currency. {@code SKIPPED} needs neither and keeps the known amount.
     *
     * @param current the state of the occurrence read under the row lock
     * @param target the requested state
     * @param payment the money of a {@code PAID_MANUAL} request; ignored for {@code SKIPPED}
     * @return the first violation, or empty when the settlement is allowed
     */
    public static Optional<SettleViolation> check(
            OccurrenceStatus current, OccurrenceStatus target, @Nullable ManualPayment payment) {
        Optional<SettleViolation> request = checkRequest(target, payment);
        if (request.isPresent()) {
            return request;
        }
        return current.isSettled() ? Optional.of(SettleViolation.ALREADY_SETTLED) : Optional.empty();
    }

    /**
     * Whether the background task may settle the occurrence: {@code EXPECTED} with a due date of today
     * or earlier, in a service with the {@code AUTO} settle mode. Checked again under the row lock;
     * the amount stays as it was, also when unknown.
     */
    public static boolean canAutoSettle(
            OccurrenceStatus status, @Nullable LocalDate dueDate, boolean serviceIsAuto, LocalDate today) {
        return serviceIsAuto && status == OccurrenceStatus.EXPECTED && dueDate != null && !dueDate.isAfter(today);
    }

    private static Optional<SettleViolation> checkRequest(OccurrenceStatus target, @Nullable ManualPayment payment) {
        return switch (target) {
            case SKIPPED -> Optional.empty();
            case PAID_MANUAL -> checkPayment(payment);
            default -> Optional.of(SettleViolation.TARGET_NOT_ALLOWED);
        };
    }

    private static Optional<SettleViolation> checkPayment(@Nullable ManualPayment payment) {
        if (payment == null || payment.amount() == null) {
            return Optional.of(SettleViolation.AMOUNT_REQUIRED);
        }
        return PaymentAmounts.isValid(payment.amount())
                ? checkCurrency(payment.resolvedCurrency())
                : Optional.of(SettleViolation.AMOUNT_INVALID);
    }

    private static Optional<SettleViolation> checkCurrency(@Nullable String currency) {
        boolean usable = currency != null && PaymentAmounts.isCurrencyCode(currency);
        return usable ? Optional.empty() : Optional.of(SettleViolation.CURRENCY_REQUIRED);
    }
}
