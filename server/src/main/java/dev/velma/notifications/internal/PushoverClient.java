package dev.velma.notifications.internal;

import dev.velma.notifications.PushoverProperties;
import dev.velma.notifications.SendResult;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.JsonNode;

/** One Pushover Message API call; the response body is never logged or stored (ADR 0013). */
@Slf4j
@Component
@RequiredArgsConstructor
class PushoverClient {

    private static final String TOKEN_FIELD = "token";

    private static final String USER_FIELD = "user";

    private static final String MESSAGE_FIELD = "message";

    private static final String TITLE_FIELD = "title";

    private static final String URL_FIELD = "url";

    private static final String STATUS_FIELD = "status";

    private static final int STATUS_OK = 1;

    private final RestClient restClient;

    private final PushoverProperties properties;

    SendResult send(PushoverCredentials credentials, PushoverContent content) {
        MultiValueMap<String, String> form = formOf(credentials, content);
        SendResult result;
        try {
            ResponseEntity<JsonNode> response = restClient
                    .post()
                    .uri(properties.apiUrl())
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .toEntity(JsonNode.class);

            result = classify(response);
        } catch (RestClientResponseException response) {
            result = failureFor(response);
        } catch (ResourceAccessException unreachable) {
            result = unavailable(unreachable);
        } catch (RestClientException other) {
            result = unavailable(other);
        }

        return result;
    }

    private SendResult classify(ResponseEntity<JsonNode> response) {
        int status = response.getStatusCode().value();
        if (status != HttpStatus.OK.value()) {
            log.debug("Pushover answered with the unexpected HTTP status {}.", status);
            return SendResult.permanentFailure("pushover-rejected");
        }

        JsonNode body = response.getBody();
        boolean accepted = body != null && body.path(STATUS_FIELD).asInt() == STATUS_OK;
        if (!accepted) {
            log.debug("Pushover answered 200 without an accepted status.");
        }

        return accepted ? SendResult.success() : SendResult.permanentFailure("pushover-rejected");
    }

    private static SendResult failureFor(RestClientResponseException response) {
        HttpStatusCode status = response.getStatusCode();
        log.debug("Pushover answered with HTTP status {}.", status.value());
        if (status.is4xxClientError()) {
            return SendResult.permanentFailure("pushover-rejected");
        }

        return SendResult.failure("pushover-unavailable");
    }

    private static SendResult unavailable(RestClientException failure) {
        log.debug("The Pushover request did not complete.", failure);
        return SendResult.failure("pushover-unavailable");
    }

    private MultiValueMap<String, String> formOf(PushoverCredentials credentials, PushoverContent content) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add(TOKEN_FIELD, credentials.applicationToken());
        form.add(USER_FIELD, credentials.userKey());
        form.add(TITLE_FIELD, content.title());
        form.add(MESSAGE_FIELD, content.message());
        String url = content.url();
        if (url != null) {
            form.add(URL_FIELD, url);
        }

        return form;
    }
}
