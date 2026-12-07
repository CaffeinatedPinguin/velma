package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.notifications.internal.NotificationSettingsStore;
import dev.velma.notifications.internal.PushoverNotificationChannel;
import dev.velma.testsupport.NotificationChannelProbe;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.web.ApiException;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class PushoverSettingsIntegrationTest extends SecurityIntegrationTest {

    private static final String SETTINGS = "/api/v1/notification-settings";

    private static final String PUSHOVER = SETTINGS + "/pushover";

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @BeforeEach
    void resetProbe() {
        bean(NotificationChannelProbe.class).reset();
    }

    @Test
    void aPersonWithoutKeysSeesPushoverAsNotConfigured() throws Exception {
        // given
        Person person = person("pushover-empty-" + UUID.randomUUID());

        // when
        MvcResult result = getSettings(person);

        // then
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(configuredOf(result)).isFalse();
        assertThat(availableOf(result)).isTrue();
    }

    @Test
    void savingKeysStoresCiphertextAndReturnsNoKeyValue() throws Exception {
        // given
        Person person = person("pushover-save-" + UUID.randomUUID());
        String token = "app-" + UUID.randomUUID();
        String key = "user-" + UUID.randomUUID();

        // when
        MvcResult result = save(person, token, key);

        // then
        assertThat(statusOf(result)).isEqualTo(200);
        String response = bodyOf(result);
        assertThat(response).doesNotContain(token).doesNotContain(key);
        assertThat(configuredOf(result)).isTrue();
        StoredColumns stored = storedColumns(person);
        assertThat(stored.applicationToken()).isNotEqualTo(token).doesNotContain(token);
        assertThat(stored.userKey()).isNotEqualTo(key).doesNotContain(key);
        NotificationEncryption encryption = bean(NotificationEncryption.class);
        String decryptedToken = encryption.decrypt(stored.applicationToken());
        String decryptedKey = encryption.decrypt(stored.userKey());
        assertThat(decryptedToken).isEqualTo(token);
        assertThat(decryptedKey).isEqualTo(key);
    }

    @Test
    void deletingKeysIsIdempotent() throws Exception {
        // given
        Person person = person("pushover-delete-" + UUID.randomUUID());
        save(person, "app-" + UUID.randomUUID(), "user-" + UUID.randomUUID());

        // when
        MvcResult first = deleteKeys(person);
        MvcResult second = deleteKeys(person);

        // then
        assertThat(statusOf(first)).isEqualTo(204);
        assertThat(statusOf(second)).isEqualTo(204);
        MvcResult after = getSettings(person);
        assertThat(configuredOf(after)).isFalse();
    }

    @Test
    void onePersonCannotSeeAnotherPersonsKeys() throws Exception {
        // given
        Person owner = person("pushover-owner-" + UUID.randomUUID());
        Person other = person("pushover-other-" + UUID.randomUUID());
        save(owner, "app-" + UUID.randomUUID(), "user-" + UUID.randomUUID());

        // when
        MvcResult result = getSettings(other);

        // then
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(configuredOf(result)).isFalse();
    }

    @Test
    void aServerWithoutEncryptionRejectsSavingKeys() {
        // given
        Person person = person("pushover-encryption-" + UUID.randomUUID());
        NotificationEncryption unavailable =
                new NotificationEncryption(new NotificationEncryptionProperties(null, null));
        NotificationSettingsStore store = bean(NotificationSettingsStore.class);
        PushoverNotificationChannel channel = bean(PushoverNotificationChannel.class);
        NotificationSettingsService service = new NotificationSettingsService(store, unavailable, channel);

        // when
        // then
        assertThatThrownBy(() -> service.savePushover(person.id(), "app-token", "user-key"))
                .isInstanceOfSatisfying(
                        ApiException.class,
                        exception -> assertThat(exception.getErrorCode())
                                .isEqualTo(NotificationError.NOTIFICATION_ENCRYPTION_UNAVAILABLE));
        assertThat(rowsOf(person)).isZero();
    }

    @Test
    void emptyKeysAreRejectedWithoutStoringAnything() throws Exception {
        // given
        Person person = person("pushover-invalid-" + UUID.randomUUID());
        MockHttpServletRequestBuilder request = put(PUSHOVER)
                .with(login(person))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"applicationToken\":\"\",\"userKey\":\"\"}");

        // when
        MvcResult result = perform(request);

        // then
        assertThat(statusOf(result)).isEqualTo(400);
        assertThat(codeOf(result)).isEqualTo("validation_failed");
        assertThat(rowsOf(person)).isZero();
    }

    @Test
    void aTestMessageWithoutStoredKeysAnswersConflict() throws Exception {
        // given
        Person person = person("pushover-test-empty-" + UUID.randomUUID());
        MockHttpServletRequestBuilder request =
                post(PUSHOVER + "/test").with(login(person)).with(csrf());

        // when
        MvcResult result = perform(request);

        // then
        int sends = bean(NotificationChannelProbe.class).sends("/settings");
        assertThat(statusOf(result)).isEqualTo(409);
        assertThat(codeOf(result)).isEqualTo("pushover_not_configured");
        assertThat(sends).isZero();
    }

    @Test
    void anAcceptedTestMessageAnswersNoContent() throws Exception {
        // given
        Person person = person("pushover-test-ok-" + UUID.randomUUID());
        save(person, "app-" + UUID.randomUUID(), "user-" + UUID.randomUUID());
        MockHttpServletRequestBuilder request =
                post(PUSHOVER + "/test").with(login(person)).with(csrf());

        // when
        MvcResult result = perform(request);

        // then
        int sends = bean(NotificationChannelProbe.class).sends("/settings");
        assertThat(statusOf(result)).isEqualTo(204);
        assertThat(sends).isEqualTo(1);
    }

    @Test
    void aRejectedTestMessageAnswersWithTheClosedErrorWithoutProviderDetails() throws Exception {
        // given
        Person person = person("pushover-test-failed-" + UUID.randomUUID());
        save(person, "app-" + UUID.randomUUID(), "user-" + UUID.randomUUID());
        bean(NotificationChannelProbe.class).failPermanently("/settings");
        MockHttpServletRequestBuilder request =
                post(PUSHOVER + "/test").with(login(person)).with(csrf());

        // when
        MvcResult result = perform(request);

        // then
        assertThat(statusOf(result)).isEqualTo(502);
        assertThat(codeOf(result)).isEqualTo("pushover_test_failed");
        assertThat(bodyOf(result)).doesNotContain("the test channel rejected the message permanently");
    }

    @Test
    void keysEncryptedWithAnotherPasswordMakeTheTestMessageFailPermanently() throws Exception {
        // given the stored keys were encrypted by another deployment of the same server
        Person person = person("pushover-other-password-" + UUID.randomUUID());
        save(person, "app-" + UUID.randomUUID(), "user-" + UUID.randomUUID());
        NotificationEncryption otherPassword = new NotificationEncryption(
                new NotificationEncryptionProperties("another-password", "0123456789abcdef"));
        UUID personId = person.id().value();
        jdbc().sql("update notification_setting set application_token = ?, user_key = ? where person_id = ?")
                .param(otherPassword.encrypt("app-token"))
                .param(otherPassword.encrypt("user-key"))
                .param(personId)
                .update();
        NotificationSettingsService service = new NotificationSettingsService(
                bean(NotificationSettingsStore.class),
                bean(NotificationEncryption.class),
                bean(PushoverNotificationChannel.class));

        // when the real channel cannot decrypt them and the test endpoint reports its closed error
        // then the failure is a 502, never a 500 from the decryption exception
        assertThatThrownBy(() -> service.sendPushoverTest(person.id()))
                .isInstanceOfSatisfying(ApiException.class, exception -> {
                    assertThat(exception.getErrorCode()).isEqualTo(NotificationError.PUSHOVER_TEST_FAILED);
                    assertThat(NotificationError.PUSHOVER_TEST_FAILED.getStatus())
                            .isEqualTo(HttpStatus.BAD_GATEWAY);
                });
    }

    @Test
    void twoConcurrentFirstSavesKeepOneRow() throws Exception {
        // given
        NotificationSettingsService service = bean(NotificationSettingsService.class);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            for (int index = 0; index < 10; index++) {
                Person person = person("pushover-race-" + UUID.randomUUID());
                CountDownLatch start = new CountDownLatch(1);
                Future<Void> first =
                        executor.submit(saveConcurrently(service, person, "app-a-" + index, "user-a-" + index, start));
                Future<Void> second =
                        executor.submit(saveConcurrently(service, person, "app-b-" + index, "user-b-" + index, start));

                // when both requests insert for the first time at the same moment
                start.countDown();

                // then the person row lock serialises them and the unique constraint is never hit
                assertThatCode(() -> first.get(30, TimeUnit.SECONDS)).doesNotThrowAnyException();
                assertThatCode(() -> second.get(30, TimeUnit.SECONDS)).doesNotThrowAnyException();
                assertThat(rowsOf(person)).isEqualTo(1);
            }
        } finally {
            executor.shutdownNow();
        }
    }

    private static Callable<Void> saveConcurrently(
            NotificationSettingsService service, Person person, String token, String key, CountDownLatch start) {
        return () -> {
            start.await();
            service.savePushover(person.id(), token, key);
            return null;
        };
    }

    private MvcResult getSettings(Person person) throws Exception {
        MockHttpServletRequestBuilder request = get(SETTINGS).with(login(person));
        return perform(request);
    }

    private MvcResult deleteKeys(Person person) throws Exception {
        MockHttpServletRequestBuilder request =
                delete(PUSHOVER).with(login(person)).with(csrf());
        return perform(request);
    }

    private MvcResult save(Person person, String token, String key) throws Exception {
        String body = "{\"applicationToken\":\"" + token + "\",\"userKey\":\"" + key + "\"}";
        MockHttpServletRequestBuilder request = put(PUSHOVER)
                .with(login(person))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
        return perform(request);
    }

    private StoredColumns storedColumns(Person person) {
        UUID personId = person.id().value();
        return jdbc().sql("select application_token, user_key from notification_setting where person_id = ?")
                .param(personId)
                .query((resultSet, row) ->
                        new StoredColumns(resultSet.getString("application_token"), resultSet.getString("user_key")))
                .single();
    }

    private long rowsOf(Person person) {
        UUID personId = person.id().value();
        return jdbc().sql("select count(*) from notification_setting where person_id = ?")
                .param(personId)
                .query(Long.class)
                .single();
    }

    private boolean configuredOf(MvcResult result) throws Exception {
        JsonNode body = jsonOf(result);
        return body.path("configured").asBoolean();
    }

    private boolean availableOf(MvcResult result) throws Exception {
        JsonNode body = jsonOf(result);
        return body.path("available").asBoolean();
    }

    private static String codeOf(MvcResult result) throws Exception {
        JsonNode body = jsonOf(result);
        return body.path("code").asString();
    }

    private static JsonNode jsonOf(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    private record StoredColumns(String applicationToken, String userKey) {}
}
