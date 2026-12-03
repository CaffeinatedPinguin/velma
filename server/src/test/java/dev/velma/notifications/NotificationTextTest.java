package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.Language;
import java.util.Locale;
import java.util.Map;
import java.util.MissingResourceException;
import java.util.ResourceBundle;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class NotificationTextTest {

    private static final String BUNDLE_NAME = "notifications.messages";

    private static final PersonId PERSON = new PersonId(UUID.randomUUID());

    private final NotificationText text = new NotificationText();

    @Test
    void rendersPolishTaskReminder() {
        // given
        NotificationMessage message = message("task.reminder", "Zadanie");
        // when
        String rendered = text.render(Language.PL, message);
        // then
        assertThat(rendered).isEqualTo("Przypomnienie o zadaniu: Zadanie");
    }

    @Test
    void rendersEnglishTaskReminder() {
        // given
        NotificationMessage message = message("task.reminder", "Task");
        // when
        String rendered = text.render(Language.EN, message);
        // then
        assertThat(rendered).isEqualTo("Task reminder: Task");
    }

    @Test
    void rendersPolishPaymentReminder() {
        // given
        NotificationMessage message = message("payment.reminder", "Rachunek");
        // when
        String rendered = text.render(Language.PL, message);
        // then
        assertThat(rendered).isEqualTo("Przypomnienie o płatności: Rachunek");
    }

    @Test
    void rendersEnglishPaymentReminder() {
        // given
        NotificationMessage message = message("payment.reminder", "Bill");
        // when
        String rendered = text.render(Language.EN, message);
        // then
        assertThat(rendered).isEqualTo("Payment reminder: Bill");
    }

    @Test
    void bundlesHaveTheSameKeysInBothLanguages() {
        // when
        Set<String> polish = keys(Language.PL);
        Set<String> english = keys(Language.EN);
        // then
        assertThat(polish).containsExactlyInAnyOrderElementsOf(english);
        assertThat(english).containsExactlyInAnyOrderElementsOf(polish);
    }

    @Test
    void rejectsAKeyMissingFromTheLanguage() {
        // given
        NotificationMessage message = message("missing.key", "Zadanie");
        // when
        Throwable failure = catchThrowable(() -> text.render(Language.PL, message));
        // then
        assertThat(failure).isInstanceOf(MissingResourceException.class);
    }

    private static NotificationMessage message(String key, String title) {
        return new NotificationMessage(PERSON, key, Map.of("title", title), "/detail");
    }

    private static Set<String> keys(Language language) {
        String code = language.name().toLowerCase(Locale.ROOT);
        Locale locale = Locale.of(code);
        return ResourceBundle.getBundle(BUNDLE_NAME, locale).keySet();
    }
}
