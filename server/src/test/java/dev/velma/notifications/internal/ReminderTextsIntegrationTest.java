package dev.velma.notifications.internal;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import dev.velma.identity.profile.Language;
import dev.velma.identity.profile.ProfileService;
import dev.velma.notifications.NotificationMessage;
import dev.velma.tasks.TaskReminders;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** The texts of task and payment reminders on the real application context, in both languages. */
class ReminderTextsIntegrationTest extends SecurityIntegrationTest {

    private static final Map<String, String> TASK =
            Map.of("title", "Raport", "deadline", "2026-03-10 09:00", "minutes", "60");

    private static final Map<String, String> PAYMENT = Map.of("title", "Internet", "amount", "", "date", "2026-03-20");

    @Test
    void aTaskReminderIsTranslatedToPolishAndEnglish() {
        // given
        Person polish = personWith(Language.PL);
        Person english = personWith(Language.EN);

        // when
        PushoverContent pl = content(polish, TaskReminders.MESSAGE_KEY, TASK, "/tasks/1");
        PushoverContent en = content(english, TaskReminders.MESSAGE_KEY, TASK, "/tasks/1");

        // then
        assertThat(pl.title()).isEqualTo("Przypomnienie: Raport");
        assertThat(en.title()).isEqualTo("Reminder: Raport");
        assertThat(pl.message()).contains("Raport").doesNotContain("task.reminder");
        assertThat(en.message()).contains("Raport").doesNotContain("task.reminder");
    }

    @Test
    void aPaymentReminderIsTranslatedAndShowsAnUnknownAmountInTheLanguageOfThePerson() {
        // given
        Person polish = personWith(Language.PL);
        Person english = personWith(Language.EN);
        String url = "/payments/services/1";

        // when
        PushoverContent pl = content(polish, "payments.reminder.due_soon", PAYMENT, url);
        PushoverContent en = content(english, "payments.reminder.due_soon", PAYMENT, url);

        // then
        assertThat(pl.title()).isEqualTo("Do zapłaty: Internet");
        assertThat(pl.message()).contains("nieznana", "2026-03-20");
        assertThat(en.title()).isEqualTo("Payment due: Internet");
        assertThat(en.message()).contains("unknown", "2026-03-20");
    }

    private Person personWith(Language language) {
        Person person = person("texts-" + UUID.randomUUID());
        bean(ProfileService.class).setLanguage(person.id(), language);

        return person;
    }

    private PushoverContent content(Person person, String key, Map<String, String> parameters, String url) {
        var message = new NotificationMessage(person.id(), key, parameters, url);
        return bean(PushoverMessageFactory.class).content(message);
    }
}
