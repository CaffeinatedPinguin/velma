package dev.velma.tokens;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.velma.identity.Person;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.time.Instant;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class RateLimitIntegrationTest extends SecurityIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final int LIMIT = 60;

    private static final String NOTES = "/api/v1/notes";

    @Test
    void aTokenIsLimitedPerTokenWith429AndSeparateLimitsForAnotherToken() throws Exception {
        // given
        Person person = person("rate-limit-" + UUID.randomUUID());
        ApiTokenService tokens = bean(ApiTokenService.class);
        CreatedApiToken first = tokens.create(person.id(), "first", TokenScope.READ, null);
        CreatedApiToken second = tokens.create(person.id(), "second", TokenScope.READ, null);
        String firstToken = first.token();
        String secondToken = second.token();

        // when
        for (int request = 0; request < LIMIT; request++) {
            MvcResult allowed = performWithToken(firstToken);
            assertThat(statusOf(allowed)).as("request %d", request + 1).isEqualTo(200);
        }

        MvcResult limited = performWithToken(firstToken);
        MvcResult otherToken = performWithToken(secondToken);

        // then
        assertThat(statusOf(limited)).isEqualTo(429);
        String contentType = limited.getResponse().getContentType();
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        String body = bodyOf(limited);
        JsonNode problem = MAPPER.readTree(body);
        String code = problem.path("code").asString();
        assertThat(code).isEqualTo("too_many_requests");
        String retryAfter = headerOf(limited, HttpHeaders.RETRY_AFTER);
        assertThat(retryAfter).isNotNull();
        long seconds = Long.parseLong(retryAfter);
        assertThat(seconds).isBetween(1L, 60L);
        assertThat(statusOf(otherToken)).isEqualTo(200);
    }

    @Test
    void aLimitedRequestDoesNotReachTheDatabase() throws Exception {
        // given
        Person person = person("rate-limit-db-" + UUID.randomUUID());
        CreatedApiToken token = bean(ApiTokenService.class).create(person.id(), "db", TokenScope.READ, null);
        String rawToken = token.token();
        for (int request = 0; request < LIMIT; request++) {
            MvcResult allowed = performWithToken(rawToken);
            assertThat(statusOf(allowed)).isEqualTo(200);
        }

        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);
        counting.reset();

        // when
        MvcResult limited = performWithToken(rawToken);

        // then
        assertThat(statusOf(limited)).isEqualTo(429);
        assertThat(counting.statementCount()).isZero();
    }

    @Test
    void differentUnknownTokensAreLimitedPerClientBeforeDatabaseLookup() throws Exception {
        // given
        String clientAddress = "203.0.113.10";
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);
        for (int request = 0; request < LIMIT; request++) {
            MvcResult rejected = performWithToken(unknownToken(request), clientAddress);
            assertThat(statusOf(rejected)).isEqualTo(401);
        }

        counting.reset();

        // when
        MvcResult limited = performWithToken(unknownToken(LIMIT), clientAddress);

        // then
        assertThat(statusOf(limited)).isEqualTo(429);
        assertThat(headerOf(limited, HttpHeaders.RETRY_AFTER)).isNotNull();
        assertThat(counting.statementCount()).isZero();
    }

    @Test
    void lastUsedAtIsWrittenAtMostOncePerMinutePerToken() throws Exception {
        // given
        Person person = person("rate-limit-usage-" + UUID.randomUUID());
        ApiTokenService tokens = bean(ApiTokenService.class);
        TestClock clock = bean(TestClock.class);
        Instant base = Instant.parse("2026-05-01T12:00:00Z");
        clock.pinAt(base);
        try {
            CreatedApiToken created = tokens.create(person.id(), "usage", TokenScope.READ, null);
            UUID tokenId = created.apiToken().id();
            String rawToken = created.token();

            // when
            MvcResult first = performWithToken(rawToken);
            Instant firstUsed = lastUsedAt(tokenId);
            clock.pinAt(base.plusSeconds(30));
            MvcResult withinMinute = performWithToken(rawToken);
            Instant afterSecondUse = lastUsedAt(tokenId);
            clock.pinAt(base.plusSeconds(61));
            MvcResult afterMinute = performWithToken(rawToken);
            Instant afterThirdUse = lastUsedAt(tokenId);

            // then
            assertThat(statusOf(first)).isEqualTo(200);
            assertThat(firstUsed).isEqualTo(base);
            assertThat(statusOf(withinMinute)).isEqualTo(200);
            assertThat(afterSecondUse).isEqualTo(firstUsed);
            assertThat(statusOf(afterMinute)).isEqualTo(200);
            assertThat(afterThirdUse).isEqualTo(base.plusSeconds(61));
        } finally {
            clock.clearPin();
        }
    }

    /** A guesser never repeats a token, so only the limit per client address can stop it. */
    private static String unknownToken(int number) {
        return "vl_%043d".formatted(number);
    }

    private Instant lastUsedAt(UUID tokenId) {
        return jdbc().sql("SELECT last_used_at FROM api_token WHERE id = ?")
                .param(tokenId)
                .query(Instant.class)
                .single();
    }

    private MvcResult performWithToken(String token) throws Exception {
        MockHttpServletRequestBuilder request = get(NOTES).header(HttpHeaders.AUTHORIZATION, bearer(token));
        return perform(request);
    }

    private MvcResult performWithToken(String token, String clientAddress) throws Exception {
        MockHttpServletRequestBuilder request =
                get(NOTES).header(HttpHeaders.AUTHORIZATION, bearer(token)).with(remoteAddress(clientAddress));

        return perform(request);
    }

    private static RequestPostProcessor remoteAddress(String address) {
        return request -> {
            request.setRemoteAddr(address);
            return request;
        };
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }
}
