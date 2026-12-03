package dev.velma.notifications;

import dev.velma.identity.PersonId;
import dev.velma.web.ApplicationRelativeUrl;
import java.net.URI;
import java.util.Map;
import org.springframework.util.StringUtils;

/**
 * One notification for one person: an i18n key with its parameters and the relative in-app URL the
 * recipient should open. The key is translated by the server; the URL is always application-relative.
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
        requireParseable(relativeUrl);
        parameters = Map.copyOf(parameters);
    }

    private static void requireParseable(String relativeUrl) {
        try {
            URI.create(relativeUrl);
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("A notification URL must be a valid relative URL.", exception);
        }
    }
}
