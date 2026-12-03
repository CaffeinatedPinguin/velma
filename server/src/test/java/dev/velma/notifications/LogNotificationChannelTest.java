package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.PersonId;
import dev.velma.notifications.internal.LogNotificationChannel;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class LogNotificationChannelTest {

    @Test
    void returnsSuccessWithoutLoggingTheSentDeliveryAtInfo(CapturedOutput output) {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        NotificationMessage message =
                new NotificationMessage(person, "task.reminder", Map.of("title", "Zadanie"), "/tasks/1");
        // when
        SendResult result = new LogNotificationChannel().send(message);
        // then the delivery task owns the INFO line; the channel stays at DEBUG (ADR 0002/0010)
        assertThat(result.accepted()).isTrue();
        assertThat(output).doesNotContain("Sent notification");
    }
}
