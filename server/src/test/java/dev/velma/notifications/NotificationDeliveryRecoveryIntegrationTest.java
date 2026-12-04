package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.PersonId;
import dev.velma.notifications.internal.NotificationDeliveryTask;
import dev.velma.testsupport.NotificationChannelProbe;
import dev.velma.testsupport.PostgresIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

/** A stored row that no longer passes the message validation must not block the rest of the batch. */
@ExtendWith(OutputCaptureExtension.class)
class NotificationDeliveryRecoveryIntegrationTest extends PostgresIntegrationTest {

    private static final Instant BASE = Instant.parse("2026-01-01T00:00:00Z");

    private static final PersonId PERSON = new PersonId(UUID.randomUUID());

    private static final String PARAMETER_SECRET = "parameter-secret-must-not-be-logged";

    @BeforeEach
    void reset() {
        probe().reset();
        clock().pinAt(BASE);
        jdbc().sql("delete from notification_delivery").update();
    }

    @AfterEach
    void clearClock() {
        clock().clearPin();
    }

    @Test
    void anUnrecoverableRowIsMarkedFailedWhileTheRestOfTheBatchIsSent(CapturedOutput output) {
        // given
        schedule("broken", "/broken");
        schedule("valid", "/valid");
        jdbc().sql("update notification_delivery set relative_url = ? where deduplication_key = ?")
                .param("http://example.com/broken")
                .param("broken")
                .update();
        // when
        bean(NotificationDeliveryTask.class).run();
        // then
        assertThat(status("broken")).isEqualTo("FAILED");
        assertThat(status("valid")).isEqualTo("SENT");
        assertThat(sends("/broken")).isZero();
        assertThat(sends("/valid")).isEqualTo(1);
        assertThat(output.getOut()).contains("cannot be rebuilt");
        assertThat(output.getOut()).doesNotContain(PARAMETER_SECRET);
    }

    private void schedule(String key, String url) {
        Map<String, String> parameters = Map.of("title", PARAMETER_SECRET);
        NotificationMessage message = new NotificationMessage(PERSON, "task.reminder", parameters, url);
        bean(NotificationService.class).schedule(message, BASE, key);
    }

    private String status(String key) {
        return jdbc().sql("select status from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(String.class)
                .single();
    }

    private NotificationChannelProbe probe() {
        return bean(NotificationChannelProbe.class);
    }

    private int sends(String url) {
        return probe().sends(url);
    }

    private TestClock clock() {
        return bean(TestClock.class);
    }
}
