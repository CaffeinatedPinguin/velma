package dev.velma.audit;

import dev.velma.audit.internal.SecurityEventStore;
import java.time.Clock;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Appends security events in their own transaction, so a denial still commits its event (ADR 0005). */
@Slf4j
@Service
@RequiredArgsConstructor
public class SecurityEventLog {

    private final SecurityEventStore store;

    private final Clock clock;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(SecurityEvent event) {
        store.append(UUID.randomUUID(), clock.instant(), event);
        log.debug("Recorded security event {} of kind {}", event.reason(), event.kind());
    }
}
