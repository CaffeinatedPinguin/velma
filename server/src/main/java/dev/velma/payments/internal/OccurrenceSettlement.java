package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentOccurrence;
import dev.velma.payments.SettleCommand;
import dev.velma.payments.domain.ManualPayment;
import dev.velma.payments.domain.PaymentAmounts;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.SettlePolicy;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * One attempt of each settling step, run by {@link OccurrenceTransactions} inside a transaction. Every step
 * takes the locks in the order of ADR 0003 and decides on what it reads under them; an empty answer means the
 * ids read before the locks turned out stale and the step has to start again. A settled occurrence cancels the
 * reminders its new state made pointless.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class OccurrenceSettlement {

    private final PaymentOccurrenceRepository occurrences;

    private final OccurrenceLocks locks;

    private final OccurrenceMethods methods;

    private final ReminderCancellations cancellations;

    /** Settles by hand as paid or skipped. */
    Optional<PaymentOccurrence> settle(PersonId owner, UUID id, SettleCommand command, Instant now) {
        OccurrenceRoute route = locks.routeOf(owner, id);
        boolean paying = command.target() == PaymentStatus.PAID_MANUAL;
        boolean explicit = paying && command.methodId() != null;
        UUID wanted = wantedMethod(command, route, paying, explicit);
        PaymentMethodEntity method = wanted == null ? null : methods.lock(owner, wanted, explicit);
        PaymentServiceEntity service = locks.lockServiceOf(owner, route);
        boolean usesDefault = paying && !explicit && route.chosenMethodId() == null;
        boolean staleDefault = usesDefault && service != null && route.defaultMovedTo(service.getDefaultMethodId());
        Optional<PaymentOccurrence> settled = Optional.empty();
        if (staleDefault) {
            log.debug("The default method of payment {} moved; the settlement starts again.", id);
        } else {
            PaymentOccurrenceEntity occurrence = locks.lockOccurrence(owner, id);
            ManualPayment payment = paying ? paymentOf(command, occurrence, service) : null;
            checkPolicy(occurrence, command, payment);
            PaymentStatus before = occurrence.getStatus();
            if (payment == null) {
                occurrence.skip(command.note());
            } else {
                pay(occurrence, payment, command, new Settlement(method, explicit, now));
            }

            settled = Optional.of(closed(owner, occurrence, service, before));
        }

        return settled;
    }

    private static @Nullable UUID wantedMethod(
            SettleCommand command, OccurrenceRoute route, boolean paying, boolean explicit) {
        UUID wanted = null;
        if (paying) {
            wanted = explicit ? command.methodId() : route.suggestedMethodId();
        }

        return wanted;
    }

    private static ManualPayment paymentOf(
            SettleCommand command, PaymentOccurrenceEntity occurrence, @Nullable PaymentServiceEntity service) {
        String serviceCurrency = service == null ? null : service.getCurrency();
        return new ManualPayment(command.amount(), command.currency(), occurrence.getCurrency(), serviceCurrency);
    }

    private static void checkPolicy(
            PaymentOccurrenceEntity occurrence, SettleCommand command, @Nullable ManualPayment payment) {
        SettlePolicy.check(occurrence.getStatus(), command.target(), payment).ifPresent(violation -> {
            log.debug("Rejected a settlement of payment {}: {}.", occurrence.getId(), violation);
            throw SettleRejections.of(violation);
        });
    }

    /** The method and the moment a manual payment is made with. */
    private static final class Settlement {

        private final @Nullable PaymentMethodEntity method;

        private final boolean explicit;

        private final Instant now;

        private Settlement(@Nullable PaymentMethodEntity method, boolean explicit, Instant now) {
            this.method = method;
            this.explicit = explicit;
            this.now = now;
        }
    }

    private void pay(
            PaymentOccurrenceEntity occurrence, ManualPayment paid, SettleCommand command, Settlement settlement) {
        BigDecimal raw = Objects.requireNonNull(paid.amount());
        BigDecimal amount = PaymentAmounts.normalize(raw);
        String currency = Objects.requireNonNull(paid.resolvedCurrency());
        Instant paidAt = command.paidAt() == null ? settlement.now : command.paidAt();
        PaymentMethodEntity method = settlement.method;
        UUID settledWith = method == null ? null : methods.useForManualSettlement(method, settlement.explicit);
        occurrence.pay(amount, currency, paidAt, settledWith);
        occurrence.noteIfGiven(command.note());
    }

    /** Flushes a settled occurrence and cancels the reminders its new state made pointless. */
    private PaymentOccurrence closed(
            PersonId owner,
            PaymentOccurrenceEntity occurrence,
            @Nullable PaymentServiceEntity service,
            PaymentStatus before) {
        occurrences.flush();
        cancellations.afterSettle(owner, occurrence, service, before);

        return PaymentServiceMapper.toOccurrence(occurrence);
    }
}
