package dev.velma.notifications;

import dev.velma.identity.profile.Language;
import java.text.MessageFormat;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.ResourceBundle;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * Renders the text of a notification from the module resource bundles. A template uses named
 * <code>{parameter}</code> placeholders; they are filled from {@link NotificationMessage#parameters()}
 * and formatted through {@link MessageFormat}. A key missing in the requested language is an error.
 */
@Component
public class NotificationText {

    private static final String BUNDLE_NAME = "notifications.messages";

    private static final Pattern PLACEHOLDER = Pattern.compile("\\{([a-zA-Z][a-zA-Z0-9_.]*)}");

    private static final String SINGLE_QUOTE = "'";

    private static final String DOUBLE_QUOTE = "''";

    public String render(Language language, NotificationMessage message) {
        ResourceBundle bundle = bundle(language);
        String template = bundle.getString(message.messageKey());
        return format(template, message.parameters(), locale(language));
    }

    private static ResourceBundle bundle(Language language) {
        return ResourceBundle.getBundle(BUNDLE_NAME, locale(language));
    }

    private static Locale locale(Language language) {
        String code = language.name().toLowerCase(Locale.ROOT);
        return Locale.of(code);
    }

    private static String format(String template, Map<String, String> parameters, Locale locale) {
        Matcher matcher = PLACEHOLDER.matcher(escapeQuotes(template));
        StringBuilder pattern = new StringBuilder();
        List<String> names = new ArrayList<>();
        while (matcher.find()) {
            String name = matcher.group(1);
            int index = indexOf(names, name);
            String replacement = "{" + index + "}";
            matcher.appendReplacement(pattern, Matcher.quoteReplacement(replacement));
        }
        matcher.appendTail(pattern);
        Object[] arguments = arguments(names, parameters);
        return new MessageFormat(pattern.toString(), locale).format(arguments);
    }

    private static String escapeQuotes(String template) {
        return template.replace(SINGLE_QUOTE, DOUBLE_QUOTE);
    }

    private static int indexOf(List<String> names, String name) {
        int index = names.indexOf(name);
        if (index < 0) {
            index = names.size();
            names.add(name);
        }
        return index;
    }

    private static Object[] arguments(List<String> names, Map<String, String> parameters) {
        Object[] arguments = new Object[names.size()];
        for (int i = 0; i < names.size(); i++) {
            String name = names.get(i);
            String value = parameters.get(name);
            if (value == null) {
                throw new IllegalArgumentException("Missing notification parameter " + name + ".");
            }
            arguments[i] = value;
        }
        return arguments;
    }
}
