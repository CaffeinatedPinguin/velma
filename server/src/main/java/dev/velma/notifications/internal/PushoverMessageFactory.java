package dev.velma.notifications.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.Language;
import dev.velma.identity.profile.ProfileService;
import dev.velma.notifications.NotificationMessage;
import dev.velma.notifications.PublicUrl;
import dev.velma.notifications.PushoverLimits;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.context.MessageSource;
import org.springframework.stereotype.Component;

/** Turns a message key and its parameters into the localized Pushover content (ADR 0013). */
@Component
@RequiredArgsConstructor
class PushoverMessageFactory {

    private static final String MESSAGE_PREFIX = "notifications.";

    private static final String TITLE_SUFFIX = ".title";

    private static final String MESSAGE_SUFFIX = ".message";

    private static final String TITLE_PARAMETER = "title";

    private static final String DEADLINE_PARAMETER = "deadline";

    private static final String MINUTES_PARAMETER = "minutes";

    private static final String AMOUNT_PARAMETER = "amount";

    private static final String DATE_PARAMETER = "date";

    private static final String UNKNOWN_AMOUNT_CODE = "notifications.amount.unknown";

    private final MessageSource messages;

    private final ProfileService profiles;

    private final PublicUrl publicUrl;

    PushoverContent content(NotificationMessage message) {
        PersonId person = message.person();
        Locale locale = localeOf(profiles.effectiveLanguage(person, null));
        Map<String, String> parameters = message.parameters();
        String title = parameter(parameters, TITLE_PARAMETER);
        String deadline = parameter(parameters, DEADLINE_PARAMETER);
        String minutes = parameter(parameters, MINUTES_PARAMETER);
        String amount = amountOf(parameters, locale);
        String date = parameter(parameters, DATE_PARAMETER);
        List<Object> arguments = List.of(title, deadline, minutes, amount, date);
        String key = MESSAGE_PREFIX + message.messageKey();
        String localizedTitle = resolve(key + TITLE_SUFFIX, List.of(title), locale, message.messageKey());
        String localizedMessage = resolve(key + MESSAGE_SUFFIX, arguments, locale, message.messageKey());
        String link = publicUrl.link(message.relativeUrl()).orElse(null);

        return new PushoverContent(
                PushoverLimits.truncate(localizedTitle, PushoverLimits.TITLE_MAX_LENGTH),
                PushoverLimits.truncate(localizedMessage, PushoverLimits.MESSAGE_MAX_LENGTH),
                link);
    }

    private String resolve(String code, List<Object> arguments, Locale locale, String fallback) {
        String resolved = messages.getMessage(code, arguments.toArray(), fallback, locale);
        return Objects.requireNonNull(resolved, "A notification message key must resolve.");
    }

    /** The amount text of a message; an amount that was sent empty reads "unknown" in the language of the person. */
    private String amountOf(Map<String, String> parameters, Locale locale) {
        String amount = parameter(parameters, AMOUNT_PARAMETER);
        if (amount.isBlank() && parameters.containsKey(AMOUNT_PARAMETER)) {
            return resolve(UNKNOWN_AMOUNT_CODE, List.of(), locale, "unknown");
        }

        return amount;
    }

    private static Locale localeOf(Language language) {
        return language == Language.PL ? Locale.forLanguageTag("pl") : Locale.ENGLISH;
    }

    private static String parameter(Map<String, String> parameters, String name) {
        return parameters.getOrDefault(name, "");
    }
}
