package dev.velma.identity.profile;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

class TimeZonePropertiesTest {

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withInitializer(new ConfigDataApplicationContextInitializer())
            .withUserConfiguration(TimeConfiguration.class);

    @Test
    void theProductionApplicationYmlBindsTheDefaultZone() {
        runner.run(context -> {
            assertThat(context).hasNotFailed();
            String configured = context.getEnvironment().getRequiredProperty("velma.time.zone");
            TimeProperties properties = context.getBean(TimeProperties.class);
            assertThat(properties.zone()).isEqualTo(ZoneId.of(configured));
        });
    }

    @Test
    void anInvalidZoneFailsTheContextStartup() {
        runner.withPropertyValues("velma.time.zone=Mars/Base").run(context -> {
            assertThat(context).hasFailed();
            Throwable failure = Objects.requireNonNull(context.getStartupFailure());
            assertThat(failure).hasRootCauseInstanceOf(DateTimeException.class);
        });
    }
}
