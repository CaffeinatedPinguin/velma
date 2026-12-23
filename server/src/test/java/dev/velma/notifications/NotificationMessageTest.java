package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.identity.PersonId;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.function.Supplier;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

class NotificationMessageTest {

    private static final PersonId PERSON = new PersonId(UUID.randomUUID());

    @Test
    void rejectsBlankKey() {
        assertThatThrownBy(() -> new NotificationMessage(PERSON, " ", Map.of(), "/ok"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsProtocolRelativeUrl() {
        assertThatThrownBy(() -> new NotificationMessage(PERSON, "task.reminder", Map.of(), "//evil.example"))
                .isInstanceOf(IllegalArgumentException.class);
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

    @ParameterizedTest(name = "{0}")
    @MethodSource("lengthCases")
    void acceptsTheMaximumLengthAndRejectsOneMore(
            String field, NotificationMessage accepted, Supplier<NotificationMessage> tooLong) {
        // when the value sits exactly at the limit
        assertThat(accepted).as("%s at the limit", field).isNotNull();
        // then one more character is rejected
        assertThatThrownBy(tooLong::get)
                .as("%s one over the limit", field)
                .isInstanceOf(IllegalArgumentException.class);
    }

    private static Stream<Arguments> lengthCases() {
        String messageKey = "k".repeat(NotificationLimits.MESSAGE_KEY_MAX_LENGTH);
        NotificationMessage maxMessageKey = new NotificationMessage(PERSON, messageKey, Map.of(), "/ok");
        Supplier<NotificationMessage> tooLongMessageKey =
                () -> new NotificationMessage(PERSON, messageKey + "k", Map.of(), "/ok");

        String relativeUrl = "/" + "u".repeat(NotificationLimits.RELATIVE_URL_MAX_LENGTH - 1);
        NotificationMessage maxRelativeUrl = new NotificationMessage(PERSON, "task.reminder", Map.of(), relativeUrl);
        Supplier<NotificationMessage> tooLongRelativeUrl =
                () -> new NotificationMessage(PERSON, "task.reminder", Map.of(), relativeUrl + "u");

        String parameterName = "n".repeat(NotificationLimits.PARAMETER_NAME_MAX_LENGTH);
        NotificationMessage maxParameterName =
                new NotificationMessage(PERSON, "task.reminder", Map.of(parameterName, "value"), "/ok");

        Supplier<NotificationMessage> tooLongParameterName =
                () -> new NotificationMessage(PERSON, "task.reminder", Map.of(parameterName + "n", "value"), "/ok");

        String parameterValue = "v".repeat(NotificationLimits.PARAMETER_VALUE_MAX_LENGTH);
        NotificationMessage maxParameterValue =
                new NotificationMessage(PERSON, "task.reminder", Map.of("title", parameterValue), "/ok");

        Supplier<NotificationMessage> tooLongParameterValue =
                () -> new NotificationMessage(PERSON, "task.reminder", Map.of("title", parameterValue + "v"), "/ok");

        return Stream.of(
                lengthCase("message key", maxMessageKey, tooLongMessageKey),
                lengthCase("relative URL", maxRelativeUrl, tooLongRelativeUrl),
                lengthCase("parameter name", maxParameterName, tooLongParameterName),
                lengthCase("parameter value", maxParameterValue, tooLongParameterValue));
    }

    private static Arguments lengthCase(
            String field, NotificationMessage accepted, Supplier<NotificationMessage> tooLong) {
        return Arguments.of(field, accepted, tooLong);
    }
}
