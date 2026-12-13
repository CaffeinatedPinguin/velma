package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

class PushoverEndpointConfigurationTest {

    private static final String API_URL = "velma.notifications.pushover.api-url";

    private static final String ALLOW_PLAIN_HTTP = "velma.notifications.pushover.allow-plain-http";

    private static final String API_URL_MESSAGE =
            "velma.notifications.pushover.api-url must be https unless allow-plain-http is true.";

    private static final String PLAIN_HTTP_URL = "http://api.pushover.net/1/messages.json";

    private static final String TEST_SERVER_URL = "http://127.0.0.1:8080/1/messages.json";

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withInitializer(new ConfigDataApplicationContextInitializer())
            .withUserConfiguration(NotificationConfiguration.class);

    @Test
    void theProductionApplicationYmlKeepsThePushoverEndpointOnHttps() {
        runner.run(context -> {
            assertThat(context).hasNotFailed();
            String configured = context.getEnvironment().getRequiredProperty(API_URL);
            PushoverProperties properties = context.getBean(PushoverProperties.class);
            String scheme = properties.apiUrl().getScheme();
            assertThat(configured).startsWith("https://");
            assertThat(scheme).isEqualToIgnoringCase("https");
        });
    }

    @Test
    void aPlainHttpPushoverEndpointStopsTheProductionConfiguration() {
        runner.withPropertyValues(API_URL + "=" + PLAIN_HTTP_URL).run(context -> {
            assertThat(context).hasFailed();
            Throwable failure = Objects.requireNonNull(context.getStartupFailure());
            assertThat(failure)
                    .hasRootCauseInstanceOf(IllegalArgumentException.class)
                    .hasRootCauseMessage(API_URL_MESSAGE);
        });
    }

    @Test
    void aLoopbackPlainHttpEndpointIsRejectedWithoutTheTestFlag() {
        runner.withPropertyValues(API_URL + "=" + TEST_SERVER_URL).run(context -> {
            assertThat(context).hasFailed();
            Throwable failure = Objects.requireNonNull(context.getStartupFailure());
            assertThat(failure)
                    .hasRootCauseInstanceOf(IllegalArgumentException.class)
                    .hasRootCauseMessage(API_URL_MESSAGE);
        });
    }

    @Test
    void aLoopbackTestServerMayUsePlainHttpWhenTheTestFlagIsSet() {
        runner.withPropertyValues(API_URL + "=" + TEST_SERVER_URL, ALLOW_PLAIN_HTTP + "=true")
                .run(context -> assertThat(context).hasNotFailed());
    }
}
