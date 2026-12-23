package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentProperties;
import dev.velma.payments.domain.PaymentScheduleCalculator;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.web.ApiException;
import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/** The checks a write of a service makes on its default method and on the size of its schedule. */
@Component
@RequiredArgsConstructor
class ServiceRules {

    private static final String DEFAULT_METHOD_POINTER = "/defaultMethodId";

    private static final String ANCHOR_POINTER = "/schedule/anchor";

    private static final String ALLOWED_DATE_PARAM = "allowedDate";

    private final PaymentMethodRepository methods;

    private final PaymentProperties properties;

    /**
     * Takes the lock of the default method before any service lock. A method of another person is not
     * found, like a missing one.
     */
    void lockDefaultMethod(PersonId owner, @Nullable UUID methodId) {
        if (methodId != null
                && methods.findLockedByIdAndPersonId(methodId, owner.value()).isEmpty()) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_NOT_FOUND, DEFAULT_METHOD_POINTER);
        }
    }

    /**
     * Requires the method to be a valid default: not retired and not a single-use card. The method the
     * service already has stays valid even after it was retired, so editing a service never fails on it.
     */
    void requireUsableMethod(PersonId owner, @Nullable UUID methodId, @Nullable UUID currentMethodId) {
        if (methodId == null || methodId.equals(currentMethodId)) {
            return;
        }

        PaymentMethodEntity method = methods.findByIdAndPersonId(methodId, owner.value())
                .orElseThrow(() -> ApiException.atField(PaymentError.PAYMENT_METHOD_NOT_FOUND, DEFAULT_METHOD_POINTER));

        if (method.isRetired()) {
            throw ApiException.atField(PaymentError.PAYMENT_SERVICE_METHOD_RETIRED, DEFAULT_METHOD_POINTER);
        }

        if (method.isSingleUse()) {
            throw ApiException.atField(PaymentError.PAYMENT_SERVICE_METHOD_SINGLE_USE, DEFAULT_METHOD_POINTER);
        }
    }

    /** Rejects a schedule that holds more periods up to the last reached one than the configured limit. */
    void requireWithinLimit(ScheduleRule rule, @Nullable LocalDate end, LocalDate today) {
        LocalDate last = rule.unit().latestReachablePeriod(today);
        LocalDate upTo = end != null && end.isBefore(last) ? end : last;
        long count = PaymentScheduleCalculator.countPeriodsBetween(rule, rule.effectiveFrom(), upTo);
        if (count > properties.maxGeneratedPeriods()) {
            throw ApiException.atField(PaymentError.PAYMENT_SCHEDULE_TOO_LONG, ANCHOR_POINTER);
        }
    }

    ApiException scheduleChangeNotAllowed(Optional<LocalDate> allowed) {
        Map<String, Object> params = allowed.<Map<String, Object>>map(
                        date -> Map.of(ALLOWED_DATE_PARAM, date.toString()))
                .orElse(Map.of());

        return ApiException.atField(PaymentError.SCHEDULE_CHANGE_NOT_ALLOWED, "/startsOn", params);
    }
}
