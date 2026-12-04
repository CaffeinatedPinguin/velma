package dev.velma.security.local;

import dev.velma.security.SecurityProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Wires the password policy with the configured accounts, so the dummy hash cost is fixed at startup.
 * The bean is created here instead of annotating {@link LocalPassword}: that constructor computes the
 * dummy hash, and {@code ServerConventionsTest.beansUseLombokConstructors} (ADR 0006) rejects a
 * hand-written constructor on a {@code @Component}, while a Lombok constructor cannot run the work.
 */
@Configuration(proxyBeanMethods = false)
class LocalLoginConfiguration {

    @Bean
    LocalPassword localPassword(SecurityProperties properties) {
        return new LocalPassword(properties);
    }
}
