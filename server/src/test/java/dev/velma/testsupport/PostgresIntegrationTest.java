package dev.velma.testsupport;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.postgresql.PostgreSQLContainer;

/**
 * PostgreSQL integration tests share one singleton container and the shared {@code test} profile.
 * A test that needs no extra configuration reuses the same Spring context, so the clock lives in
 * the profile and the base configuration.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Import({
    TestClockConfiguration.class,
    FileStorageProbeConfiguration.class,
    NotificationChannelProbeConfiguration.class,
    QueryCountingConfiguration.class
})
public abstract class PostgresIntegrationTest extends IntegrationTestSupport {

    @ServiceConnection
    protected static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:17-alpine");

    static {
        POSTGRES.start();
    }
}
