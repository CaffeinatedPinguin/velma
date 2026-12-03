package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.identity.PersonId;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class NotificationMessageTest {

    private static final PersonId PERSON = new PersonId(UUID.randomUUID());

    @Test
    void rejectsBlankKey() {
        assertThatThrownBy(() -> new NotificationMessage(PERSON, " ", Map.of(), "/ok"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsBlankUrl() {
        assertThatThrownBy(() -> new NotificationMessage(PERSON, "task.reminder", Map.of(), " "))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsProtocolRelativeUrl() {
        assertThatThrownBy(() -> new NotificationMessage(PERSON, "task.reminder", Map.of(), "//evil.example"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsRepeatedSlashUrl() {
        assertThatThrownBy(() -> new NotificationMessage(PERSON, "task.reminder", Map.of(), "/a//b"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsAbsoluteUrl() {
        assertThatThrownBy(() -> new NotificationMessage(PERSON, "task.reminder", Map.of(), "http://evil.example"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void acceptsApplicationRelativeUrl() {
        // when
        NotificationMessage message = new NotificationMessage(PERSON, "task.reminder", Map.of(), "/ok");
        // then
        assertThat(message.relativeUrl()).isEqualTo("/ok");
    }

    @Test
    void copiesParametersImmutably() {
        // given
        Map<String, String> parameters = new HashMap<>();
        parameters.put("title", "Zadanie");
        // when
        NotificationMessage message = new NotificationMessage(PERSON, "task.reminder", parameters, "/tasks/42");
        parameters.put("title", "Changed");
        // then
        assertThat(message.parameters()).containsExactlyEntriesOf(Map.of("title", "Zadanie"));
        assertThatThrownBy(() -> message.parameters().put("other", "value"))
                .isInstanceOf(UnsupportedOperationException.class);
    }
}
