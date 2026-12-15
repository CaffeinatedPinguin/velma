package dev.velma.files;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.util.unit.DataSize;

class FilePropertiesTest {

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withInitializer(new ConfigDataApplicationContextInitializer())
            .withUserConfiguration(FileConfiguration.class);

    @Test
    void theProductionApplicationYmlBindsTheRootAndTheLimit() {
        runner.run(context -> {
            assertThat(context).hasNotFailed();
            String maxSize = context.getEnvironment().getRequiredProperty("velma.files.max-size");
            String maxRequestSize = context.getEnvironment().getRequiredProperty("velma.files.max-request-size");
            assertThat(DataSize.parse(maxRequestSize)).isGreaterThan(DataSize.parse(maxSize));
        });
    }

    @Test
    void aNonPositiveLimitFailsTheContextStartup() {
        runner.withPropertyValues("velma.files.max-size=0B")
                .run(context -> assertThat(context).hasFailed());
    }
}
