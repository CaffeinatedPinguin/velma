package dev.velma.identity;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

class TimeZonePropertiesTest {

    private final ApplicationContextRunner runner =
            new ApplicationContextRunner().withUserConfiguration(TimeConfiguration.class);

    @Test
    void theConfiguredZoneIsBound() {
        runner.withPropertyValues("velma.time.zone=Europe/Warsaw").run(context -> {
            assertThat(context).hasNotFailed();
            TimeProperties properties = context.getBean(TimeProperties.class);
            assertThat(properties.zone()).isEqualTo(ZoneId.of("Europe/Warsaw"));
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
