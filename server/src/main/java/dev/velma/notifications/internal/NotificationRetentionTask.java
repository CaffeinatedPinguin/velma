package dev.velma.notifications.internal;

import dev.velma.background.BackgroundTask;
import dev.velma.notifications.NotificationProperties;
import java.time.Clock;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/** Removes terminal deliveries after the retention window (ADR 0010). */
@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationRetentionTask implements BackgroundTask {

    private static final String NAME = "notification-retention";

    private final NotificationDeliveryStore store;

    private final Clock clock;

    private final NotificationProperties properties;

    @Override
    public String name() {
        return NAME;
    }

    @Override
    public Duration period() {
        return properties.retentionPeriod();
    }

    @Override
    public void run() {
        int removed = store.deleteExpired(clock.instant());
        if (removed > 0) {
            log.info("Removed {} terminal notification deliveries.", removed);
        } else {
            log.debug("No terminal notification deliveries to remove.");
        }
    }
}
