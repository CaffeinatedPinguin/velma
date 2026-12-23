package dev.velma.tokens;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import dev.velma.identity.Person;
import dev.velma.testsupport.ContractFile;
import dev.velma.testsupport.ContractOperations;
import dev.velma.testsupport.ContractOperations.ContractOperation;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * The contract-driven scope matrix of API tokens (ADR 0005): a new operation fails here until it is
 * either opened for tokens or listed below as reachable from a browser session only.
 */
@Tag("guard")
class TokenScopeContractTest extends SecurityIntegrationTest {

    /** Accounts, sessions, tokens, payments, the vault, attachments of a parent and search need a browser session. */
    private static final Pattern SESSION_ONLY =
            Pattern.compile("/api/v1/(admin|auth|me|payments|payment-methods|search|vault)(/.*)?|.*/attachments(/.*)?");

    private static final Pattern PATH_VARIABLE = Pattern.compile("\\{[^}]+}");

    private static final int FORBIDDEN = 403;

    @Test
    void aTokenReachesExactlyTheOperationsOfItsScope() throws Exception {
        // given
        Person person = person("scope-matrix-" + UUID.randomUUID());
        List<String> offenders = new ArrayList<>();

        // when
        for (ContractOperation operation : operations()) {
            boolean open = !SESSION_ONLY.matcher(operation.path()).matches();
            boolean read = "get".equals(operation.method());
            collect(offenders, person, operation, TokenScope.READ, open && read);
            collect(offenders, person, operation, TokenScope.WRITE, open);
        }

        // then
        assertThat(offenders).isEmpty();
    }

    /** Every request has a fresh token, so the limit per token never answers instead of the scope. */
    private void collect(
            List<String> offenders, Person person, ContractOperation operation, TokenScope scope, boolean expected)
            throws Exception {
        CreatedApiToken token = bean(ApiTokenService.class).create(person.id(), "matrix", scope, null);
        String secret = token.token();
        MvcResult result = perform(requestFor(operation, secret));
        boolean allowed = statusOf(result) != FORBIDDEN;
        if (allowed != expected) {
            offenders.add(scope + " " + operation.operationId() + " allowed=" + allowed);
        }
    }

    private static MockHttpServletRequestBuilder requestFor(ContractOperation operation, String token) {
        String methodName = operation.method().toUpperCase(Locale.ROOT);
        String id = UUID.randomUUID().toString();
        String path = PATH_VARIABLE.matcher(operation.path()).replaceAll(id);

        return request(HttpMethod.valueOf(methodName), path)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}");
    }

    private static List<ContractOperation> operations() throws Exception {
        String contract = Files.readString(ContractFile.path());
        JsonNode paths = JsonMapper.builder().build().readTree(contract).path("paths");

        return ContractOperations.read(paths);
    }
}
