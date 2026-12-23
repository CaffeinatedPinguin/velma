package dev.velma.notifications.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.Language;
import dev.velma.identity.profile.ProfileService;
import dev.velma.notifications.NotificationMessage;
import dev.velma.notifications.PublicUrl;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.context.support.ResourceBundleMessageSource;

/** The localized text of a payment reminder: the amount, the unknown amount and the link. */
class PushoverMessageFactoryTest {

    private static final String DUE_SOON = "payments.reminder.due_soon";

    @Test
    void aKnownAmountAndTheDateAreShownInThePolishMessage() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        PushoverMessageFactory factory = factory(person, Language.PL);
        var message = message(person, "Internet", "49.90 PLN");

        // when
        PushoverContent content = factory.content(message);

        // then
        assertThat(content.title()).isEqualTo("Do zapłaty: Internet");
        assertThat(content.message()).contains("Internet", "49.90 PLN", "2026-03-20");
        assertThat(content.url()).isEqualTo("https://app.example.test/payments/occurrences/1");
    }

    @Test
    void anUnknownAmountReadsUnknownInTheLanguageOfThePerson() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());

        // when
        PushoverContent polish = factory(person, Language.PL).content(message(person, "Prąd", ""));
        PushoverContent english = factory(person, Language.EN).content(message(person, "Power", ""));

        // then
        assertThat(polish.message()).contains("nieznana");
        assertThat(english.message()).contains("unknown");
    }

    private static NotificationMessage message(PersonId person, String title, String amount) {
        Map<String, String> parameters = Map.of("title", title, "amount", amount, "date", "2026-03-20");
        return new NotificationMessage(person, DUE_SOON, parameters, "/payments/occurrences/1");
    }

    private static PushoverMessageFactory factory(PersonId person, Language language) {
        ProfileService profiles = mock(ProfileService.class);
        when(profiles.effectiveLanguage(person, null)).thenReturn(language);
        ResourceBundleMessageSource source = new ResourceBundleMessageSource();
        source.setBasename("messages");
        source.setDefaultEncoding(StandardCharsets.UTF_8.name());
        source.setFallbackToSystemLocale(false);

        return new PushoverMessageFactory(source, profiles, new PublicUrl("https://app.example.test"));
    }
}
