package dev.velma.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import dev.velma.testsupport.ContractFile;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/**
 * The contract-driven owner isolation test: every public operation must answer 401 without a
 * session, and every operation with a path variable must declare how another person sees 404.
 */
class OwnerIsolationContractTest extends SecurityIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final List<String> HTTP_METHODS = List.of("get", "post", "put", "patch", "delete");

    private static final Set<String> WRITE_METHODS = Set.of("post", "put", "patch", "delete");

    private static final Set<String> PUBLIC_OPERATIONS = Set.of();

    private static final Pattern PATH_VARIABLE = Pattern.compile("\\{[^}]+}");

    /** One fixture per operation with a path variable; a missing entry fails the test by operationId. */
    private static final Map<String, IsolationFixture> FIXTURES = Map.of();

    @Test
    void everyOperationRejectsAnUnauthenticatedCaller() throws Exception {
        // when
        List<ContractOperation> operations = operations();

        // then
        for (ContractOperation operation : operations) {
            if (PUBLIC_OPERATIONS.contains(operation.operationId())) {
                continue;
            }
            MvcResult result = perform(requestFor(operation));
            int status = statusOf(result);
            assertThat(status).as(operation.operationId()).isEqualTo(401);
        }
    }

    @Test
    void everyOperationWithAPathVariableHasAnIsolationFixture() throws Exception {
        // when
        List<ContractOperation> pathOperations = operations().stream()
                .filter(operation -> hasPathVariable(operation.path()))
                .toList();

        // then
        for (ContractOperation operation : pathOperations) {
            assertThat(FIXTURES)
                    .as("operation %s needs an isolation fixture", operation.operationId())
                    .containsKey(operation.operationId());
        }
        for (ContractOperation operation : pathOperations) {
            String operationId = operation.operationId();
            IsolationFixture fixture = Objects.requireNonNull(FIXTURES.get(operationId));
            fixture.verify(operation);
        }
    }

    private MockHttpServletRequestBuilder requestFor(ContractOperation operation) {
        String methodName = operation.method().toUpperCase(Locale.ROOT);
        HttpMethod method = HttpMethod.valueOf(methodName);
        String path = concretePath(operation.path());
        MockHttpServletRequestBuilder builder = request(method, path);
        if (WRITE_METHODS.contains(operation.method())) {
            builder = builder.contentType(MediaType.APPLICATION_JSON).content("{}");
        }
        return builder.with(csrf());
    }

    private static String concretePath(String template) {
        String id = UUID.randomUUID().toString();
        return PATH_VARIABLE.matcher(template).replaceAll(id);
    }

    private static boolean hasPathVariable(String path) {
        return PATH_VARIABLE.matcher(path).find();
    }

    private static List<ContractOperation> operations() throws Exception {
        String contract = Files.readString(ContractFile.path());
        JsonNode paths = MAPPER.readTree(contract).path("paths");
        List<ContractOperation> operations = new ArrayList<>();
        for (String path : paths.propertyNames()) {
            addOperations(path, paths.path(path), operations);
        }
        return operations;
    }

    private static void addOperations(String path, JsonNode methods, List<ContractOperation> operations) {
        for (String method : HTTP_METHODS) {
            JsonNode operation = methods.path(method);
            if (operation.isObject()) {
                String operationId = operation.path("operationId").asString();
                operations.add(new ContractOperation(method, path, operationId));
            }
        }
    }

    /** An operation as described by the committed contract. */
    record ContractOperation(String method, String path, String operationId) {}

    /** A check that another person receives 404 on the operation's own resource. */
    @FunctionalInterface
    private interface IsolationFixture {

        void verify(ContractOperation operation) throws Exception;
    }
}
