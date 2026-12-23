package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.LocalAccount;
import dev.velma.identity.PersonService;
import dev.velma.identity.web.ProfilePaths;
import dev.velma.security.local.LocalPassword;
import dev.velma.security.session.UserSessions;
import dev.velma.testsupport.PostgresIntegrationTest;
import dev.velma.testsupport.TestHttpClient;
import dev.velma.web.ApiPaths;
import dev.velma.web.CurrentUser;
import java.net.http.HttpResponse;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class LocalPasswordChangeIntegrationTest extends PostgresIntegrationTest {

    private static final String USERNAME = "forced-password-change";

    private static final String TEMPORARY_PASSWORD = "temporary password!";

    private static final String NEW_PASSWORD = "new permanent password!";

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @LocalServerPort
    private int port;

    @BeforeEach
    void createTemporaryAccount() {
        LocalPassword passwords = bean(LocalPassword.class);
        String passwordHash = passwords.encode(TEMPORARY_PASSWORD);
        bean(PersonService.class).createLocalAccount(USERNAME, passwordHash);
    }

    @AfterEach
    void removeTemporaryAccountAndSessions() {
        PersonService persons = bean(PersonService.class);
        LocalAccount account = persons.findLocalAccountByUsername(USERNAME).orElse(null);
        if (account != null && account.personId() != null) {
            java.util.UUID personId = account.personId().value();
            CurrentUser user = new CurrentUser(personId);
            bean(UserSessions.class).revokeOthers(user, null, "127.0.0.1");
        }

        jdbc().sql("DELETE FROM local_account WHERE username = ?")
                .param(USERNAME)
                .update();
    }

    @Test
    void invalidChangesAreRejectedAndAValidChangeRotatesTheSessionAndRevokesOthers() throws Exception {
        // given
        TestHttpClient first = signIn();
        TestHttpClient second = signIn();
        String oldSession = first.cookie("SESSION");

        // when
        HttpResponse<String> me = first.get(ApiPaths.ME);
        HttpResponse<String> blocked = first.get(ProfilePaths.LANGUAGE);
        String wrongCurrentBody = changeBody("wrong password", NEW_PASSWORD);
        HttpResponse<String> wrongCurrent = first.post(ApiPaths.CHANGE_PASSWORD, wrongCurrentBody);
        String shortNewBody = changeBody(TEMPORARY_PASSWORD, "short");
        HttpResponse<String> shortNew = first.post(ApiPaths.CHANGE_PASSWORD, shortNewBody);

        // then
        boolean mustChange =
                MAPPER.readTree(me.body()).path("mustChangePassword").asBoolean();

        String blockedCode = MAPPER.readTree(blocked.body()).path("code").asString();
        assertThat(me.statusCode()).isEqualTo(200);
        assertThat(mustChange).isTrue();
        assertThat(blocked.statusCode()).isEqualTo(403);
        assertThat(blockedCode).isEqualTo("password_change_required");
        assertThat(wrongCurrent.statusCode()).isEqualTo(400);
        assertThat(shortNew.statusCode()).isEqualTo(400);
        assertThat(first.cookie("SESSION")).isEqualTo(oldSession);

        // when
        String validChangeBody = changeBody(TEMPORARY_PASSWORD, NEW_PASSWORD);
        HttpResponse<String> changed = first.post(ApiPaths.CHANGE_PASSWORD, validChangeBody);
        HttpResponse<String> refreshedMe = first.get(ApiPaths.ME);
        HttpResponse<String> revokedMe = second.get(ApiPaths.ME);

        // then
        boolean stillMustChange =
                MAPPER.readTree(refreshedMe.body()).path("mustChangePassword").asBoolean();

        assertThat(changed.statusCode()).isEqualTo(204);
        assertThat(first.cookie("SESSION")).isNotEqualTo(oldSession);
        assertThat(refreshedMe.statusCode()).isEqualTo(200);
        assertThat(stillMustChange).isFalse();
        assertThat(eventCount("LOCAL_PASSWORD_CHANGED", "USER_ACTION")).isEqualTo(1);
        assertThat(revokedMe.statusCode()).isEqualTo(401);

        // when
        TestHttpClient oldPassword = new TestHttpClient(port);
        oldPassword.get(ApiPaths.AUTH_OPTIONS);
        String oldLoginBody = loginBody(TEMPORARY_PASSWORD);
        HttpResponse<String> oldLogin = oldPassword.post(ApiPaths.AUTH_LOGIN, oldLoginBody);
        TestHttpClient newPassword = new TestHttpClient(port);
        newPassword.get(ApiPaths.AUTH_OPTIONS);
        String newLoginBody = loginBody(NEW_PASSWORD);
        HttpResponse<String> newLogin = newPassword.post(ApiPaths.AUTH_LOGIN, newLoginBody);

        // then
        assertThat(oldLogin.statusCode()).isEqualTo(401);
        assertThat(newLogin.statusCode()).isEqualTo(204);
    }

    @Test
    void anUnlockedAccountCannotChangeToItsCurrentPassword() throws Exception {
        // given
        TestHttpClient client = signIn();

        // when
        String firstChangeBody = changeBody(TEMPORARY_PASSWORD, NEW_PASSWORD);
        HttpResponse<String> firstChange = client.post(ApiPaths.CHANGE_PASSWORD, firstChangeBody);

        // then
        assertThat(firstChange.statusCode()).isEqualTo(204);

        // when
        String repeatedPasswordBody = changeBody(NEW_PASSWORD, NEW_PASSWORD);
        HttpResponse<String> repeatedPassword = client.post(ApiPaths.CHANGE_PASSWORD, repeatedPasswordBody);
        HttpResponse<String> me = client.get(ApiPaths.ME);

        // then
        assertThat(repeatedPassword.statusCode()).isEqualTo(400);
        assertThat(me.statusCode()).isEqualTo(200);

        // when
        String voluntaryBody = changeBody(NEW_PASSWORD, "another permanent password");
        HttpResponse<String> voluntary = client.post(ApiPaths.CHANGE_PASSWORD, voluntaryBody);
        HttpResponse<String> afterChange = client.get(ApiPaths.ME);

        // then
        assertThat(voluntary.statusCode()).isEqualTo(204);
        assertThat(afterChange.statusCode()).isEqualTo(200);
    }

    @Test
    void aTemporaryPasswordSessionCanLogOut() throws Exception {
        // given
        TestHttpClient client = signIn();
        client.withHeader("X-Forwarded-Proto", "https");

        // when
        HttpResponse<String> logout = client.post(ApiPaths.LOGOUT, "{}");
        HttpResponse<String> me = client.get(ApiPaths.ME);

        // then
        String clearSiteData = logout.headers().firstValue("Clear-Site-Data").orElse("");
        assertThat(logout.statusCode()).isEqualTo(200);
        assertThat(clearSiteData).contains("cookies");
        assertThat(me.statusCode()).isEqualTo(401);
    }

    @Test
    void credentialVersionAloneInvalidatesASessionAndRecordsTheReason() throws Exception {
        // given
        TestHttpClient client = signIn();
        long before = eventCount("ACCESS_DENIED", "STALE_CREDENTIALS");
        jdbc().sql("UPDATE local_account SET credential_version = credential_version + 1 WHERE username = ?")
                .param(USERNAME)
                .update();

        // when
        HttpResponse<String> denied = client.get(ApiPaths.ME);

        // then
        assertThat(denied.statusCode()).isEqualTo(401);
        assertThat(eventCount("ACCESS_DENIED", "STALE_CREDENTIALS")).isEqualTo(before + 1);
    }

    private long eventCount(String kind, String reason) {
        return jdbc().sql("""
                SELECT count(*) FROM security_event e JOIN local_account a ON a.person_id = e.person_id
                WHERE a.username = ? AND e.kind = ? AND e.reason = ?
                """)
                .param(USERNAME)
                .param(kind)
                .param(reason)
                .query(Long.class)
                .single();
    }

    private TestHttpClient signIn() throws Exception {
        TestHttpClient client = new TestHttpClient(port);
        client.get(ApiPaths.AUTH_OPTIONS);
        String body = loginBody(TEMPORARY_PASSWORD);
        HttpResponse<String> response = client.post(ApiPaths.AUTH_LOGIN, body);
        assertThat(response.statusCode()).isEqualTo(204);

        return client;
    }

    private static String loginBody(String password) throws Exception {
        return MAPPER.writeValueAsString(Map.of("username", USERNAME, "password", password));
    }

    private static String changeBody(String currentPassword, String newPassword) throws Exception {
        return MAPPER.writeValueAsString(Map.of("currentPassword", currentPassword, "newPassword", newPassword));
    }
}
