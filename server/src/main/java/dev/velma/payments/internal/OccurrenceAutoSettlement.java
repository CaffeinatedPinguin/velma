package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.SettleMode;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.SettlePolicy;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * One attempt of the automatic settling of an occurrence, run by {@link OccurrenceTransactions} inside a
 * transaction. It takes the locks in the order of ADR 0003 and decides on what it reads under them; an empty
 * answer means the ids read before the locks turned out stale and the step has to start again.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class OccurrenceAutoSettlement {

    private final PaymentOccurrenceRepository occurrences;

    private final OccurrenceLocks locks;

    private final OccurrenceMethods methods;

    private final ReminderCancellations cancellations;

    /**
     * Settles an {@code EXPECTED} occurrence of an {@code AUTO} service for velma. The state, the due date
     * and the settle mode are checked again under the locks. The answer is {@code true} when the occurrence was
     * settled and {@code false} when someone else got there first or the row no longer qualifies.
     */
    Optional<Boolean> autoSettle(PersonId owner, UUID id, LocalDate today, ZoneId zone) {
        AutoDay day = new AutoDay(today, zone);
        return occurrences
                .routeOf(id, owner.value())
                .filter(route -> route.serviceId() != null)
                .map(route -> autoSettleRouted(owner, id, route, day))
                .orElseGet(() -> Optional.of(false));
    }

    /** Today and the zone of the person the automatic settlement works in. */
    private record AutoDay(LocalDate today, ZoneId zone) {}

    private Optional<Boolean> autoSettleRouted(PersonId owner, UUID id, OccurrenceRoute route, AutoDay day) {
        UUID wanted = route.suggestedMethodId();
        PaymentMethodEntity method = wanted == null ? null : methods.lock(owner, wanted, false);
        PaymentServiceEntity service = locks.lockServiceOf(owner, route);
        Optional<Boolean> result = Optional.of(false);
        if (service != null) {
            boolean stale = route.chosenMethodId() == null && route.defaultMovedTo(service.getDefaultMethodId());
            var target = new AutoTarget(id, service, method);
            if (stale) {
                log.debug("The default method of occurrence {} moved; the auto-settlement starts again.", id);
            }

            result = stale ? Optional.empty() : autoSettleLocked(owner, target, day);
        }

        return result;
    }

    /** The occurrence an automatic settlement works on with its locked service and method. */
    private static final class AutoTarget {

        private final UUID id;

        private final PaymentServiceEntity service;

        private final @Nullable PaymentMethodEntity method;

        private AutoTarget(UUID id, PaymentServiceEntity service, @Nullable PaymentMethodEntity method) {
            this.id = id;
            this.service = service;
            this.method = method;
        }
    }

    private Optional<Boolean> autoSettleLocked(PersonId owner, AutoTarget target, AutoDay day) {
        PaymentServiceEntity service = target.service;
        PaymentMethodEntity method = target.method;
        Optional<PaymentOccurrenceEntity> locked = occurrences.findLockedByIdAndPersonId(target.id, owner.value());
        boolean auto = service.getSettleMode() == SettleMode.AUTO;
        PaymentOccurrenceEntity occurrence = locked.orElse(null);
        boolean settle = false;
        if (occurrence != null) {
            PaymentStatus status = occurrence.getStatus();
            settle = SettlePolicy.canAutoSettle(status, occurrence.getDueDate(), auto, day.today());
        }

        if (occurrence != null && settle) {
            UUID settledWith = method == null ? null : methods.useForAutoSettlement(method);
            LocalDate due = Objects.requireNonNull(occurrence.getDueDate());
            Instant paidAt = due.atStartOfDay(day.zone()).toInstant();
            PaymentStatus before = occurrence.getStatus();
            occurrence.autoSettle(paidAt, settledWith);
            occurrences.flush();
            cancellations.afterSettle(owner, occurrence, service, before);
            log.info("Auto-settled occurrence {} of person {}.", target.id, owner.value());
        } else {
            log.debug("Occurrence {} of person {} no longer qualifies for auto-settlement.", target.id, owner.value());
        }

        return Optional.of(settle);
    }
}
