package dev.velma.search;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

class SearchPropertiesTest {

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withInitializer(new ConfigDataApplicationContextInitializer())
            .withUserConfiguration(SearchConfiguration.class);

    @Test
    void theProductionApplicationYmlBindsTheSectionLimit() {
        runner.run(context -> {
            // given
            String configured = context.getEnvironment().getRequiredProperty("velma.search.limit");

            // when
            SearchProperties properties = context.getBean(SearchProperties.class);

            // then
            assertThat(context).hasNotFailed();
            assertThat(properties.limit()).isEqualTo(Integer.parseInt(configured));
        });
    }

    @Test
    void rejectsANonPositiveLimit() {
        // when
        // then
        assertThatThrownBy(() -> new SearchProperties(0)).isInstanceOf(IllegalArgumentException.class);
    }
}
