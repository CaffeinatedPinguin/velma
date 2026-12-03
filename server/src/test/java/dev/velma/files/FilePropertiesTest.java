package dev.velma.files;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Path;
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
            String root = context.getEnvironment().getRequiredProperty("velma.files.root");
            String maxSize = context.getEnvironment().getRequiredProperty("velma.files.max-size");
            String maxRequestSize = context.getEnvironment().getRequiredProperty("velma.files.max-request-size");
            FileProperties properties = context.getBean(FileProperties.class);
            Path expectedRoot = Path.of(root).normalize();
            DataSize expectedMaxSize = DataSize.parse(maxSize);
            DataSize expectedMaxRequestSize = DataSize.parse(maxRequestSize);
            assertThat(properties.root()).isEqualTo(expectedRoot);
            assertThat(properties.maxSize()).isEqualTo(expectedMaxSize);
            assertThat(expectedMaxRequestSize).isGreaterThan(expectedMaxSize);
        });
    }

    @Test
    void aNonPositiveLimitFailsTheContextStartup() {
        runner.withPropertyValues("velma.files.max-size=0B")
                .run(context -> assertThat(context).hasFailed());
    }
}
