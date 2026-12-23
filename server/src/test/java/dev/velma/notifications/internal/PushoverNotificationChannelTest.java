package dev.velma.notifications.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.sun.net.httpserver.HttpServer;
import dev.velma.identity.PersonId;
import dev.velma.identity.profile.Language;
import dev.velma.identity.profile.ProfileService;
import dev.velma.notifications.NotificationEncryption;
import dev.velma.notifications.NotificationEncryptionProperties;
import dev.velma.notifications.NotificationMessage;
import dev.velma.notifications.PublicUrl;
import dev.velma.notifications.PushoverProperties;
import dev.velma.notifications.SendResult;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.support.ResourceBundleMessageSource;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

class PushoverNotificationChannelTest {

    private static final String PASSWORD = "test-password";

    private static final String SALT = "0123456789abcdef";

    private static final String TOKEN = "app-token";

    private static final String USER_KEY = "user-key";

    private static final String MESSAGES_PATH = "/1/messages.json";

    private static final String TITLE = "Zadanie";

    private static final Duration READ_TIMEOUT = Duration.ofSeconds(2);

    private final List<RecordedRequest> requests = new CopyOnWriteArrayList<>();

    private final NotificationEncryption encryption =
            new NotificationEncryption(new NotificationEncryptionProperties(PASSWORD, SALT));

    private HttpServer server;

    private volatile int responseStatus;

    private volatile String responseBody;

    private volatile long delayMillis;

    @BeforeEach
    void startServer() throws IOException {
        responseStatus = 200;
        responseBody = "{\"status\":1}";
        delayMillis = 0;
        requests.clear();
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext(MESSAGES_PATH, exchange -> {
            byte[] requestBody = exchange.getRequestBody().readAllBytes();
            String body = new String(requestBody, StandardCharsets.UTF_8);
            String method = exchange.getRequestMethod();
            String contentType = exchange.getRequestHeaders().getFirst("Content-Type");
            Map<String, String> form = formOf(body);
            requests.add(new RecordedRequest(method, contentType, form));
            sleep();
            byte[] response = responseBody.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(responseStatus, response.length);
            exchange.getResponseBody().write(response);
            exchange.close();
        });

        server.start();
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
    }

    @Test
    void theFormCarriesEveryProviderField() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        PushoverNotificationChannel channel = channelWith(person, new PublicUrl("https://app.example.test"));

        // when
        SendResult result = channel.send(message(person, "Zadanie"));

        // then
        assertThat(result.accepted()).isTrue();
        assertThat(requests).hasSize(1);
        RecordedRequest request = requests.getFirst();
        Map<String, String> form = request.form();
        assertThat(request.method()).isEqualTo("POST");
        assertThat(request.contentType()).contains("application/x-www-form-urlencoded");
        assertThat(form)
                .containsEntry("token", TOKEN)
                .containsEntry("user", USER_KEY)
                .containsEntry("url", "https://app.example.test/tasks/1");

        assertThat(form.get("title")).contains("Reminder");
        assertThat(form.get("message")).contains("Reminder");
    }

    @Test
    void successRequiresStatusOne() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        PushoverNotificationChannel channel = channelWith(person, new PublicUrl(""));
        responseBody = "{\"status\":0}";

        // when
        SendResult result = channel.send(message(person, TITLE));

        // then
        assertThat(result.accepted()).isFalse();
        assertThat(result.permanent()).isTrue();
    }

    @Test
    void aClientErrorIsAPermanentFailure() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        PushoverNotificationChannel channel = channelWith(person, new PublicUrl(""));
        responseStatus = 400;

        // when
        SendResult result = channel.send(message(person, TITLE));

        // then
        assertThat(result.accepted()).isFalse();
        assertThat(result.permanent()).isTrue();
    }

    @Test
    void tooManyRequestsIsAPermanentFailure() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        PushoverNotificationChannel channel = channelWith(person, new PublicUrl(""));
        responseStatus = 429;

        // when
        SendResult result = channel.send(message(person, TITLE));

        // then
        assertThat(result.accepted()).isFalse();
        assertThat(result.permanent()).isTrue();
    }

    @Test
    void aServerErrorIsTransient() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        PushoverNotificationChannel channel = channelWith(person, new PublicUrl(""));
        responseStatus = 500;

        // when
        SendResult result = channel.send(message(person, TITLE));

        // then
        assertThat(result.accepted()).isFalse();
        assertThat(result.permanent()).isFalse();
    }

    @Test
    void aTimeoutIsTransient() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        PushoverNotificationChannel channel = channelWith(person, new PublicUrl(""), Duration.ofMillis(100));
        delayMillis = 500;

        // when
        SendResult result = channel.send(message(person, TITLE));

        // then
        assertThat(result.accepted()).isFalse();
        assertThat(result.permanent()).isFalse();
    }

    @Test
    void longTextIsTruncatedWithAnEllipsis() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        PushoverNotificationChannel channel = channelWith(person, new PublicUrl(""));
        String longTitle = "x".repeat(400);

        // when
        channel.send(message(person, longTitle));

        // then
        Map<String, String> form = firstForm();
        String sentTitle = form.get("title");
        String sentMessage = Objects.requireNonNull(form.get("message"));
        assertThat(sentTitle).hasSize(250).endsWith("\u2026");
        int messageLength = sentMessage.length();
        int messageCodePoints = sentMessage.codePointCount(0, messageLength);
        assertThat(messageCodePoints).isLessThanOrEqualTo(1024);
    }

    @Test
    void withoutPublicUrlTheFormHasNoLink() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        PushoverNotificationChannel channel = channelWith(person, new PublicUrl(""));

        // when
        channel.send(message(person, TITLE));

        // then
        Map<String, String> form = firstForm();
        assertThat(form).doesNotContainKey("url");
    }

    @Test
    void aPersonWithoutKeysSendsNothing() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        NotificationSettingsStore settings = mock(NotificationSettingsStore.class);
        when(settings.find(person)).thenReturn(Optional.empty());
        PushoverNotificationChannel channel = channel(person, settings, new PublicUrl(""), READ_TIMEOUT);

        // when
        SendResult result = channel.send(message(person, TITLE));

        // then
        assertThat(result.accepted()).isTrue();
        assertThat(requests).isEmpty();
    }

    @Test
    void aServerWithoutEncryptionSendsNothing() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        NotificationSettingsStore settings = mock(NotificationSettingsStore.class);
        StoredPushoverSetting stored = storedSetting();
        when(settings.find(person)).thenReturn(Optional.of(stored));
        NotificationEncryption unavailable =
                new NotificationEncryption(new NotificationEncryptionProperties(null, null));

        PushoverNotificationChannel channel = channel(person, settings, new PublicUrl(""), READ_TIMEOUT, unavailable);

        // when
        SendResult result = channel.send(message(person, TITLE));

        // then
        assertThat(result.accepted()).isTrue();
        assertThat(requests).isEmpty();
    }

    @Test
    void anUnreadableCredentialIsAPermanentFailure() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        NotificationSettingsStore settings = mock(NotificationSettingsStore.class);
        StoredPushoverSetting stored = new StoredPushoverSetting("not-hex", encryptedUserKey());
        when(settings.find(person)).thenReturn(Optional.of(stored));
        PushoverNotificationChannel channel = channel(person, settings, new PublicUrl(""), READ_TIMEOUT);

        // when
        SendResult result = channel.send(message(person, TITLE));

        // then
        assertThat(result.accepted()).isFalse();
        assertThat(result.permanent()).isTrue();
        assertThat(requests).isEmpty();
    }

    @Test
    void aKeyEncryptedWithAnotherPasswordIsAPermanentFailure() {
        // given
        PersonId person = new PersonId(UUID.randomUUID());
        NotificationSettingsStore settings = mock(NotificationSettingsStore.class);
        StoredPushoverSetting stored = storedSetting();
        when(settings.find(person)).thenReturn(Optional.of(stored));
        NotificationEncryption otherPassword =
                new NotificationEncryption(new NotificationEncryptionProperties("another-password", SALT));

        PushoverNotificationChannel channel = channel(person, settings, new PublicUrl(""), READ_TIMEOUT, otherPassword);

        // when
        SendResult result = channel.send(message(person, TITLE));

        // then
        assertThat(result.accepted()).isFalse();
        assertThat(result.permanent()).isTrue();
        assertThat(requests).isEmpty();
    }

    private PushoverNotificationChannel channelWith(PersonId person, PublicUrl publicUrl) {
        return channelWith(person, publicUrl, READ_TIMEOUT);
    }

    private PushoverNotificationChannel channelWith(PersonId person, PublicUrl publicUrl, Duration readTimeout) {
        NotificationSettingsStore settings = mock(NotificationSettingsStore.class);
        StoredPushoverSetting stored = storedSetting();
        when(settings.find(person)).thenReturn(Optional.of(stored));

        return channel(person, settings, publicUrl, readTimeout);
    }

    private PushoverNotificationChannel channel(
            PersonId person, NotificationSettingsStore settings, PublicUrl publicUrl, Duration readTimeout) {
        return channel(person, settings, publicUrl, readTimeout, encryption);
    }

    private PushoverNotificationChannel channel(
            PersonId person,
            NotificationSettingsStore settings,
            PublicUrl publicUrl,
            Duration readTimeout,
            NotificationEncryption keyEncryption) {
        ProfileService profiles = mock(ProfileService.class);
        when(profiles.effectiveLanguage(person, null)).thenReturn(Language.EN);
        when(profiles.effectiveZone(person)).thenReturn(ZoneId.of("Europe/Warsaw"));
        PushoverMessageFactory messages = new PushoverMessageFactory(messageSource(), profiles, publicUrl);
        RestClient client = restClient(readTimeout);
        PushoverProperties pushoverProperties = properties(readTimeout);
        PushoverClient pushover = new PushoverClient(client, pushoverProperties);

        return new PushoverNotificationChannel(settings, keyEncryption, pushover, messages);
    }

    private StoredPushoverSetting storedSetting() {
        String encryptedToken = encryption.encrypt(TOKEN);
        String encryptedKey = encryptedUserKey();

        return new StoredPushoverSetting(encryptedToken, encryptedKey);
    }

    private String encryptedUserKey() {
        return encryption.encrypt(USER_KEY);
    }

    private PushoverProperties properties(Duration readTimeout) {
        String base = uri();
        URI apiUrl = URI.create(base);
        Duration connectTimeout = Duration.ofSeconds(2);

        return new PushoverProperties(apiUrl, connectTimeout, readTimeout, true);
    }

    private String uri() {
        int port = server.getAddress().getPort();
        return "http://127.0.0.1:" + port + MESSAGES_PATH;
    }

    private static RestClient restClient(Duration readTimeout) {
        HttpClient httpClient =
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();

        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(readTimeout);

        return RestClient.builder().requestFactory(factory).build();
    }

    private static ResourceBundleMessageSource messageSource() {
        ResourceBundleMessageSource source = new ResourceBundleMessageSource();
        source.setBasename("messages");
        source.setDefaultEncoding(StandardCharsets.UTF_8.name());
        source.setFallbackToSystemLocale(false);

        return source;
    }

    private static NotificationMessage message(PersonId person, String title) {
        Map<String, String> parameters = Map.of("title", title, "deadline", "2026-01-01 09:00", "minutes", "15");
        return new NotificationMessage(person, "task.reminder", parameters, "/tasks/1");
    }

    private static Map<String, String> formOf(String body) {
        Map<String, String> form = new LinkedHashMap<>();
        for (String pair : body.split("&")) {
            int separator = pair.indexOf('=');
            if (separator < 0) {
                continue;
            }

            String name = URLDecoder.decode(pair.substring(0, separator), StandardCharsets.UTF_8);
            String value = URLDecoder.decode(pair.substring(separator + 1), StandardCharsets.UTF_8);
            form.put(name, value);
        }

        return form;
    }

    private Map<String, String> firstForm() {
        return requests.getFirst().form();
    }

    private void sleep() {
        if (delayMillis == 0) {
            return;
        }

        try {
            Thread.sleep(delayMillis);
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("The stub server was interrupted.", interrupted);
        }
    }

    private record RecordedRequest(String method, String contentType, Map<String, String> form) {}
}
