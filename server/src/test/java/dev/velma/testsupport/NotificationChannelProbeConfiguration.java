package dev.velma.testsupport;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

/** Replaces the notification channel everywhere so a test can count and fail sends deterministically. */
@TestConfiguration(proxyBeanMethods = false)
class NotificationChannelProbeConfiguration {

    @Bean
    @Primary
    NotificationChannelProbe notificationChannelProbe() {
        return new NotificationChannelProbe();
    }
}
