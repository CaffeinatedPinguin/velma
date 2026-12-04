package dev.velma.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import dev.velma.files.FileService;
import dev.velma.files.FileUpload;
import dev.velma.files.StoredFile;
import dev.velma.identity.Person;
import dev.velma.security.session.UserSessions;
import dev.velma.testsupport.ContractFile;
import dev.velma.testsupport.ContractOperations;
import dev.velma.testsupport.ContractOperations.ContractOperation;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.web.CommonError;
import dev.velma.web.PublicEndpoint;
import java.io.ByteArrayInputStream;
import java.nio.file.Files;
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
import org.springframework.session.Session;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.web.method.HandlerMethod;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/**
 * The contract-driven owner isolation test: every operation that is not public must answer 401
 * without a session, every public operation must pass the chain anonymously, and every operation
 * with a path variable must declare how another person sees 404.
 */
class OwnerIsolationContractTest extends SecurityIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final Set<String> WRITE_METHODS = Set.of("post", "put", "patch", "delete");

    private static final Pattern PATH_VARIABLE = Pattern.compile("\\{[^}]+}");

    /** A request body for every public operation that documents one; a missing entry fails the test. */
    private static final Map<String, String> PUBLIC_REQUEST_BODIES =
            Map.of("logInLocally", "{\"username\":\"anonymous\",\"password\":\"wrong\"}");

    /** One fixture per operation with a path variable; a missing entry fails the test by operationId. */
    private final Map<String, IsolationFixture> fixtures =
            Map.of("revokeMySession", this::revokeMySession, "downloadFile", this::downloadFile);

    @Test
    void everyOperationRejectsAnUnauthenticatedCaller() throws Exception {
        // given
        List<ContractOperation> operations = operations();
        Map<String, HandlerMethod> handlers = ContractOperations.handlerMethods(applicationContext());

        // when
        // then
        for (ContractOperation operation : operations) {
            String key = ContractOperations.operationKey(operation.method(), operation.path());
            HandlerMethod handler = handlers.get(key);
            if (handler != null && handler.hasMethodAnnotation(PublicEndpoint.class)) {
                continue;
            }
            MvcResult result = perform(requestFor(operation));
            int status = statusOf(result);
            assertThat(status).as(operation.operationId()).isEqualTo(401);
        }
    }

    @Test
    void everyPublicOperationIsNotRejectedAsUnauthenticated() throws Exception {
        // given
        List<ContractOperation> operations = operations();
        Map<String, HandlerMethod> handlers = ContractOperations.handlerMethods(applicationContext());

        // when
        // then
        for (ContractOperation operation : operations) {
            String key = ContractOperations.operationKey(operation.method(), operation.path());
            HandlerMethod handler = handlers.get(key);
            if (handler == null || !handler.hasMethodAnnotation(PublicEndpoint.class)) {
                continue;
            }
            MvcResult result = perform(anonymousRequestFor(operation));
            assertThat(isUnauthenticatedRejection(result))
                    .as("%s is @PublicEndpoint but the chain rejects an anonymous call", operation.operationId())
                    .isFalse();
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
            assertThat(fixtures)
                    .as("operation %s needs an isolation fixture", operation.operationId())
                    .containsKey(operation.operationId());
        }
        for (ContractOperation operation : pathOperations) {
            String operationId = operation.operationId();
            IsolationFixture fixture = Objects.requireNonNull(fixtures.get(operationId));
            fixture.verify(operation);
        }
    }

    private void revokeMySession(ContractOperation operation) throws Exception {
        // given
        Person owner = person("session-owner-" + UUID.randomUUID());
        Person other = person("session-other-" + UUID.randomUUID());
        JdbcIndexedSessionRepository repository = bean(JdbcIndexedSessionRepository.class);
        Session session = createSession(repository, owner);
        String sessionId = session.getId();
        String opaqueId = UserSessions.opaqueId(sessionId);
        String path = operation.path().replace("{id}", opaqueId);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(repository.findById(sessionId)).isNotNull();
    }

    private void downloadFile(ContractOperation operation) throws Exception {
        // given
        Person owner = person("file-owner-" + UUID.randomUUID());
        Person other = person("file-other-" + UUID.randomUUID());
        FileService files = bean(FileService.class);
        byte[] content = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
        FileUpload upload = new FileUpload("scan.png", new ByteArrayInputStream(content));
        StoredFile file = files.attach(owner.id(), upload, linked -> {});
        String fileId = file.id().toString();
        String path = operation.path().replace("{fileId}", fileId);
        MockHttpServletRequestBuilder download = get(path).with(login(other));

        // when
        MvcResult result = perform(download);

        // then
        boolean stored = files.find(owner.id(), file.id()).isPresent();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored).isTrue();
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

    private MockHttpServletRequestBuilder anonymousRequestFor(ContractOperation operation) {
        String methodName = operation.method().toUpperCase(Locale.ROOT);
        HttpMethod method = HttpMethod.valueOf(methodName);
        MockHttpServletRequestBuilder builder = request(method, operation.path());
        if (operation.operation().has("requestBody")) {
            String fixture = PUBLIC_REQUEST_BODIES.get(operation.operationId());
            String body = Objects.requireNonNull(
                    fixture, () -> "public operation " + operation.operationId() + " needs a body fixture");
            builder = builder.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        if (WRITE_METHODS.contains(operation.method())) {
            builder = builder.with(csrf());
        }
        return builder;
    }

    private static boolean isUnauthenticatedRejection(MvcResult result) throws Exception {
        if (statusOf(result) != 401) {
            return false;
        }
        JsonNode body = MAPPER.readTree(bodyOf(result));
        String code = body.path("code").asString();
        return CommonError.UNAUTHENTICATED.getCode().equals(code);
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
        return ContractOperations.read(paths);
    }

    /** A check that another person receives 404 on the operation's own resource. */
    @FunctionalInterface
    private interface IsolationFixture {

        void verify(ContractOperation operation) throws Exception;
    }
}
