package dev.velma.payments.internal;

import dev.velma.payments.PaymentError;
import java.util.Optional;
import java.util.function.Supplier;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Runs a locking step in its own transaction and repeats it when the ids it read before taking the locks
 * turned out stale. Locks are taken method first, service second, occurrence last (ADR 0003); the method
 * and the service of an occurrence are read before that, so a concurrent change of the default method of
 * the service between the read and the lock is found out after the lock and the step starts again.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class OccurrenceTransactions {

    private static final int ATTEMPTS = 3;

    private final TransactionTemplate template;

    /**
     * Runs the step until it answers with a value. An empty answer means the step found its pre-lock reads
     * stale and rolled back; after the last attempt the caller gets a conflict instead of a wait for ever.
     */
    <T> T retrying(Supplier<Optional<T>> step) {
        for (int attempt = 0; attempt < ATTEMPTS; attempt++) {
            Optional<T> result = template.execute(status -> step.get());
            if (result != null && result.isPresent()) {
                return result.get();
            }

            log.debug("The occurrence step found stale reads; attempt {} of {}.", attempt + 1, ATTEMPTS);
        }

        log.warn("The occurrence step still found stale reads after {} attempts; answering a conflict.", ATTEMPTS);
        throw PaymentError.OCCURRENCE_CHANGED.exception();
    }
}
