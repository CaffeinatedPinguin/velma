package dev.velma.audit.internal;

import dev.velma.audit.SecurityEvent;
import java.time.Instant;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** The persistence step of the security audit; the entity stays inside this package. */
@Component
@RequiredArgsConstructor
public class SecurityEventStore {

    private final SecurityEventRepository events;

    public void append(UUID id, Instant occurredAt, SecurityEvent event) {
        events.save(new SecurityEventEntity(id, occurredAt, event));
    }
}
