package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.web.ApiException;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * The rules of the payment method an occurrence is added or settled with: locking it first (ADR 0003),
 * refusing a retired or spent one where the person chose it, and retiring a single-use card in the
 * transaction of the settlement.
 */
@Component
@RequiredArgsConstructor
class OccurrenceMethods {

    private static final String METHOD_POINTER = "/methodId";

    private final PaymentMethodRepository methods;

    private final ReminderCancellations cancellations;

    /**
     * Locks the method before any service or occurrence. A method the person asked for that is missing is
     * not found; one that is only implied (chosen or default) and gone cannot be, because the foreign keys
     * restrict its removal.
     */
    @Nullable
    PaymentMethodEntity lock(PersonId owner, UUID methodId, boolean explicit) {
        Optional<PaymentMethodEntity> found = methods.findLockedByIdAndPersonId(methodId, owner.value());
        if (found.isEmpty() && explicit) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_NOT_FOUND, METHOD_POINTER);
        }

        return found.orElse(null);
    }

    /** The method chosen while adding a payment must exist, be the person's and not be retired. */
    void requireChoosable(PersonId owner, @Nullable UUID methodId) {
        PaymentMethodEntity method = methodId == null ? null : lock(owner, methodId, true);
        if (method != null && method.isRetired()) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_RETIRED, METHOD_POINTER);
        }
    }

    /**
     * Applies the rules of a method a person settles with. A card another payment already used up is
     * rejected, also when it was only suggested; a retired method the person asked for is rejected; a
     * suggested method retired by the person stays valid as history. A single-use card leaves every choice
     * in this transaction.
     */
    UUID useForManualSettlement(PaymentMethodEntity method, boolean explicit) {
        if (method.isRetiredByUse()) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_SINGLE_USE_SPENT, METHOD_POINTER);
        }

        if (explicit && method.isRetired()) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_RETIRED, METHOD_POINTER);
        }

        spendIfSingleUse(method);
        return method.getId();
    }

    /**
     * The automatic settlement never fails on a method: a card another payment used up leaves the settlement
     * without a method, and a method retired by the person is still valid history.
     */
    @Nullable
    UUID useForAutoSettlement(PaymentMethodEntity method) {
        UUID used = null;
        if (!method.isRetiredByUse()) {
            spendIfSingleUse(method);
            used = method.getId();
        }

        return used;
    }

    private void spendIfSingleUse(PaymentMethodEntity method) {
        if (method.isSingleUse() && !method.isRetired()) {
            method.spend();
            PersonId owner = new PersonId(method.getPersonId());
            cancellations.card(owner, method.getId());
        }
    }
}
