package dev.velma.notifications;

import dev.velma.identity.PersonId;
import dev.velma.web.ApplicationRelativeUrl;
import java.util.Map;
import org.springframework.util.StringUtils;

/**
 * One notification for one person: a message key with its parameters and the relative in-app URL the
 * recipient should open. The URL is always application-relative.
 */
public record NotificationMessage(
        PersonId person, String messageKey, Map<String, String> parameters, String relativeUrl) {

    public NotificationMessage {
        if (!StringUtils.hasText(messageKey)) {
            throw new IllegalArgumentException("A notification message needs a key.");
        }

        if (!ApplicationRelativeUrl.isSafe(relativeUrl)) {
            throw new IllegalArgumentException(
                    "A notification URL must be application-relative, start with one '/', and carry no scheme.");
        }

        requireMaxLength(messageKey, NotificationLimits.MESSAGE_KEY_MAX_LENGTH, "The notification message key");
        requireMaxLength(relativeUrl, NotificationLimits.RELATIVE_URL_MAX_LENGTH, "The notification URL");
        parameters = Map.copyOf(parameters);
        requireParameterLengths(parameters);
    }

    private static void requireMaxLength(String value, int maxLength, String name) {
        if (NotificationLimits.isTooLong(value, maxLength)) {
            throw new IllegalArgumentException(name + " is longer than " + maxLength + " characters.");
        }
    }

    private static void requireParameterLengths(Map<String, String> parameters) {
        for (Map.Entry<String, String> parameter : parameters.entrySet()) {
            requireMaxLength(
                    parameter.getKey(), NotificationLimits.PARAMETER_NAME_MAX_LENGTH, "A notification parameter name");

            requireMaxLength(
                    parameter.getValue(),
                    NotificationLimits.PARAMETER_VALUE_MAX_LENGTH,
                    "A notification parameter value");
        }
    }
}
