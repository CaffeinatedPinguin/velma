package dev.velma.notifications;

import dev.velma.identity.PersonId;
import java.net.URI;
import java.util.Map;

/**
 * One notification for one person: an i18n key with its parameters and the relative in-app URL the
 * recipient should open. The key is translated by the server; the URL is always application-relative.
 */
public record NotificationMessage(
        PersonId person, String messageKey, Map<String, String> parameters, String relativeUrl) {

    public NotificationMessage {
        if (messageKey == null || messageKey.isBlank()) {
            throw new IllegalArgumentException("A notification message needs a key.");
        }
        requireApplicationRelativeUrl(relativeUrl);
        parameters = Map.copyOf(parameters);
    }

    private static void requireApplicationRelativeUrl(String relativeUrl) {
        boolean singleSlash = relativeUrl != null && relativeUrl.startsWith("/") && !relativeUrl.startsWith("//");
        boolean scheme = relativeUrl != null && hasScheme(relativeUrl);
        boolean backslash = relativeUrl != null && relativeUrl.indexOf('\\') >= 0;
        if (!singleSlash || scheme || backslash) {
            throw new IllegalArgumentException(
                    "A notification URL must be application-relative, start with one '/', and carry no scheme.");
        }
    }

    private static boolean hasScheme(String value) {
        try {
            return URI.create(value).getScheme() != null;
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("A notification URL must be a valid relative URL.", exception);
        }
    }
}
