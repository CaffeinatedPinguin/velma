package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.PersonId;
import dev.velma.notifications.internal.LogNotificationChannel;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class LogNotificationChannelTest {

    @Test
    void returnsSuccess() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        NotificationMessage message =
                new NotificationMessage(person, "task.reminder", Map.of("title", "Zadanie"), "/tasks/1");
        // when
        SendResult result = new LogNotificationChannel().send(message);
        // then
        assertThat(result).isEqualTo(SendResult.success());
        assertThat(result.accepted()).isTrue();
    }
}
