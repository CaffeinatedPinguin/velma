package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.velma.identity.profile.Language;
import dev.velma.tasks.TaskReminder;
import dev.velma.testsupport.ContractFile;
import dev.velma.testsupport.ContractOperations;
import dev.velma.testsupport.ContractOperations.ContractOperation;
import dev.velma.testsupport.ContractRequests;
import dev.velma.testsupport.PostgresIntegrationTest;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.method.HandlerMethod;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.SerializationFeature;
import tools.jackson.databind.json.JsonMapper;

@Tag("guard")
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "springdoc.api-docs.enabled=true")
class OpenApiContractTest extends PostgresIntegrationTest {

    private static final String DOCS_PATH = "/v3/api-docs/public";

    private static final String SCHEMA_REF_PREFIX = "#/components/schemas/";

    private static final String ERROR_SCHEMA_REF = SCHEMA_REF_PREFIX + OpenApiSchemas.EXCEPTION_NAME;

    private static final String LOCAL_USERNAME = "contract-local";

    private static final String LOCAL_PASSWORD = "correct horse battery staple";

    private static final String PASSWORD_HASH = new BCryptPasswordEncoder().encode(LOCAL_PASSWORD);

    private static final Set<String> SAFE_METHODS = Set.of("get", "head", "options", "trace");

    private static final ObjectMapper MAPPER = JsonMapper.builder()
            .enable(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS)
            .build();

    private WebApplicationContext webApplicationContext;

    private MockMvc docsMockMvc;

    @Autowired
    void setWebApplicationContext(WebApplicationContext webApplicationContext) {
        this.webApplicationContext = webApplicationContext;
    }

    @BeforeEach
    void createDocsMockMvc() {
        docsMockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext).build();
    }

    @DynamicPropertySource
    static void localAccount(DynamicPropertyRegistry registry) {
        registry.add("velma.security.local-accounts[0].username", () -> LOCAL_USERNAME);
        registry.add("velma.security.local-accounts[0].password-hash", () -> PASSWORD_HASH);
    }

    @Test
    void generatedContractMatchesTheCommittedFile() throws Exception {
        // when
        String generated = generatedContract();
        Path contract = ContractFile.path();

        // then
        if (Boolean.getBoolean("velma.openapi.update")) {
            updateContract(contract, generated);
            return;
        }
        if (!Files.exists(contract)) {
            updateContract(contract, generated);
            throw new AssertionError("api/openapi/public.json was created; rerun the test.");
        }
        String committed = Files.readString(contract);
        assertThat(generated)
                .as("The generated contract differs from api/openapi/public.json. Regenerate it with"
                        + " ./mvnw -pl server test -Dtest=OpenApiContractTest -Dvelma.openapi.update=true")
                .isEqualTo(committed);
    }

    @Test
    void nullableProfileResponseFieldsAllowNullThroughTheWholeSchema() throws Exception {
        // given
        JsonNode schemas = generatedSchemas();

        // when
        JsonNode zone = schemas.path("TimeZoneResponse").path("properties").path("zone");
        JsonNode language = schemas.path("LanguageResponse").path("properties").path("language");

        // then
        assertThat(allowsNull(zone, schemas)).as("zone must accept null").isTrue();
        assertThat(allowsNull(language, schemas))
                .as("language must accept null")
                .isTrue();
        JsonNode expectedLanguages = MAPPER.valueToTree(supportedLanguages());
        assertThat(nonNullEnum(language, schemas))
                .as("null must be an alternative to the language enum, not a replacement")
                .isEqualTo(expectedLanguages);
    }

    @Test
    void theLoginRequestStaysNonNullableAsOnMain() throws Exception {
        // given
        JsonNode schemas = generatedSchemas();
        JsonNode expected = MAPPER.readTree("""
                {
                  "properties" : {
                    "password" : { "type" : "string" },
                    "username" : { "type" : "string" }
                  },
                  "required" : [ "password", "username" ],
                  "type" : "object"
                }
                """);

        // when
        JsonNode loginRequest = schemas.path("LoginRequest");
        JsonNode properties = loginRequest.path("properties");
        JsonNode username = properties.path("username");
        JsonNode password = properties.path("password");

        // then
        assertThat(loginRequest).isEqualTo(expected);
        assertThat(allowsNull(username, schemas))
                .as("username must not accept null")
                .isFalse();
        assertThat(allowsNull(password, schemas))
                .as("password must not accept null")
                .isFalse();
    }

    @Test
    void theLanguageRequestPublishesEverySupportedLanguage() throws Exception {
        // given
        JsonNode language =
                generatedSchemas().path("LanguageRequest").path("properties").path("language");

        // when
        Set<String> published = new LinkedHashSet<>();
        language.path("enum").forEach(value -> published.add(value.asString()));

        // then
        assertThat(published).isEqualTo(supportedLanguages());
    }

    @Test
    void theOccurrenceStatusRequestPublishesOnlyTheSettledStatuses() throws Exception {
        // given
        JsonNode status = generatedSchemas()
                .path("TaskOccurrenceStatusRequest")
                .path("properties")
                .path("status");

        // when
        List<String> published = new ArrayList<>();
        status.path("enum").forEach(value -> published.add(value.asString()));

        // then
        String type = status.path("type").asString();
        assertThat(published).containsExactly("COMPLETED", "SKIPPED");
        assertThat(type).isEqualTo("string");
    }

    @Test
    void everyReminderMinuteItemPublishesTheValidationRange() throws Exception {
        // when
        JsonNode schemas = generatedSchemas();

        // then
        for (String name : List.of("TaskCreateRequest", "TaskUpdateRequest", "TaskResponse")) {
            JsonNode items =
                    schemas.path(name).path("properties").path("reminders").path("items");
            int minimum = items.path("minimum").asInt();
            int maximum = items.path("maximum").asInt();
            assertThat(minimum).as(name).isEqualTo(TaskReminder.MIN_MINUTES_BEFORE);
            assertThat(maximum).as(name).isEqualTo(TaskReminder.MAX_MINUTES_BEFORE);
        }
    }

    @Test
    void thePushoverRequestPublishesTheSameMinLengthForBothKeys() throws Exception {
        // when
        JsonNode properties = generatedSchemas().path("PushoverSettingsRequest").path("properties");

        // then
        int tokenMinLength =
                properties.path("applicationToken").path("minLength").asInt();
        int keyMinLength = properties.path("userKey").path("minLength").asInt();
        assertThat(tokenMinLength).isEqualTo(1);
        assertThat(keyMinLength).isEqualTo(1);
    }

    @Test
    void everyPathUsesTheApiPrefixAndNoTestControllerLeaks() throws Exception {
        // given
        JsonNode paths = MAPPER.readTree(generatedContract()).path("paths");

        // when
        Collection<String> names = paths.propertyNames();

        // then
        assertThat(names).allMatch(name -> name.startsWith(ApiPaths.PREFIX));
        assertThat(names).noneMatch(name -> name.startsWith(ApiPaths.PREFIX + "/test-"));
    }

    @Test
    void everyOperationIdIsUniqueAndEveryErrorResponseUsesTheProblemSchema() throws Exception {
        // given
        List<ContractOperation> operations = allOperations();
        Set<String> operationIds = new LinkedHashSet<>();

        // when
        for (ContractOperation operation : operations) {
            collectOperationId(operation, operationIds);
            assertEveryErrorResponseUsesTheProblemSchema(operation);
        }

        // then
        assertThat(operationIds).hasSize(operations.size());
    }

    @Test
    void theResolvedRequestLanguageIsNotPartOfTheContract() throws Exception {
        // given
        JsonNode contract = MAPPER.readTree(generatedContract());
        JsonNode schemas = contract.path("components").path("schemas");

        // when
        List<String> offenders = new ArrayList<>();
        for (ContractOperation operation : ContractOperations.read(contract.path("paths"))) {
            boolean takesRequestLanguage =
                    "getMe".equals(operation.operationId()) || "getLanguage".equals(operation.operationId());
            boolean documentsParameter =
                    operation.operation().path("parameters").isArray();
            boolean documentsBody = operation.operation().has("requestBody");
            if (takesRequestLanguage && (documentsParameter || documentsBody)) {
                offenders.add(operation.operationId());
            }
        }

        // then
        assertThat(schemas.has("RequestLanguage"))
                .as("the request language is resolved by the server, not sent by the client")
                .isFalse();
        assertThat(offenders).isEmpty();
    }

    @Test
    void everyOperationHasExactlyOneSuccessResponseWithItsSchema() throws Exception {
        // given
        List<ContractOperation> operations = allOperations();
        Map<String, HandlerMethod> handlers = ContractOperations.handlerMethods(webApplicationContext);

        // when
        List<String> offenders = new ArrayList<>();
        for (ContractOperation operation : operations) {
            collectSuccessOffenders(operation, handlers, offenders);
        }

        // then
        assertThat(offenders).isEmpty();
    }

    @Test
    void everyResponseSchemaRequiresEveryNonNullableField() throws Exception {
        // given
        JsonNode schemas = generatedSchemas();

        // when
        Set<String> offenders = new LinkedHashSet<>();
        for (String name : schemas.propertyNames()) {
            if (name.endsWith("Response")) {
                collectMissingRequired(name, schemas.path(name), schemas, offenders);
            }
        }

        // then
        assertThat(offenders).isEmpty();
    }

    @Test
    void errorResponsesFollowTheSecurityChain() throws Exception {
        // given
        List<ContractOperation> operations = allOperations();
        Map<String, HandlerMethod> handlers = ContractOperations.handlerMethods(webApplicationContext);

        // when
        List<String> offenders = new ArrayList<>();
        for (ContractOperation operation : operations) {
            String key = ContractOperations.operationKey(operation.method(), operation.path());
            HandlerMethod handler = handlers.get(key);
            collectErrorCodeOffenders(operation, handler, offenders);
        }

        // then
        assertThat(offenders).isEmpty();
    }

    @Test
    void publicOperationsDocumentUnauthorizedExactlyWhenTheyAnswerIt() throws Exception {
        // given
        List<ContractOperation> operations = allOperations();
        Map<String, HandlerMethod> handlers = ContractOperations.handlerMethods(webApplicationContext);
        Map<String, Integer> statuses = new LinkedHashMap<>();

        // when
        for (ContractOperation operation : operations) {
            String key = ContractOperations.operationKey(operation.method(), operation.path());
            HandlerMethod handler = handlers.get(key);
            if (handler == null || !handler.hasMethodAnnotation(PublicEndpoint.class)) {
                continue;
            }
            MvcResult result =
                    docsMockMvc.perform(ContractRequests.anonymous(operation)).andReturn();
            int status = result.getResponse().getStatus();
            statuses.put(operation.operationId(), status);
            boolean documented = operation.operation().path("responses").has("401");
            assertThat(documented)
                    .as(
                            "%s answers %d anonymously, so its 401 documentation must follow behaviour",
                            operation.operationId(), status)
                    .isEqualTo(status == 401);
        }

        // then
        assertThat(statuses).containsEntry("logInLocally", 401);
    }

    private static void collectOperationId(ContractOperation operation, Set<String> operationIds) {
        String operationId = operation.operationId();
        String label = operation.method() + " " + operation.path();
        assertThat(operationId).as(label).isNotBlank();
        operationIds.add(operationId);
    }

    private static void assertEveryErrorResponseUsesTheProblemSchema(ContractOperation operation) {
        JsonNode responses = operation.operation().path("responses");
        for (String code : responses.propertyNames()) {
            if (isErrorStatus(code)) {
                assertProblemSchema(operation, code, responses.path(code));
            }
        }
    }

    private static void assertProblemSchema(ContractOperation operation, String code, JsonNode response) {
        JsonNode problem = response.path("content").path(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        String reference = problem.path("schema").path("$ref").asString();
        String label = operation.method() + " " + operation.path() + " " + code;
        assertThat(reference).as(label).isEqualTo(ERROR_SCHEMA_REF);
    }

    private static boolean isErrorStatus(String code) {
        if (code.length() != 3 || !code.chars().allMatch(Character::isDigit)) {
            return false;
        }
        int value = Integer.parseInt(code);
        return value >= 400;
    }

    private static void collectSuccessOffenders(
            ContractOperation operation, Map<String, HandlerMethod> handlers, List<String> offenders) {
        String label = operation.method() + " " + operation.path();
        String key = ContractOperations.operationKey(operation.method(), operation.path());
        HandlerMethod handler = handlers.get(key);
        if (handler == null) {
            offenders.add(label + " has no controller method");
            return;
        }
        JsonNode responses = operation.operation().path("responses");
        List<String> successCodes = successCodes(responses);
        if (successCodes.size() != 1) {
            offenders.add(label + " has " + successCodes.size() + " success responses");
            return;
        }
        if (isVoid(handler)) {
            return;
        }
        JsonNode content = responses.path(successCodes.getFirst()).path("content");
        if (content.isEmpty()) {
            offenders.add(label + " returns a value without a documented schema");
            return;
        }
        for (String mediaType : content.propertyNames()) {
            if (!content.path(mediaType).path("schema").isObject()) {
                offenders.add(label + " " + mediaType + " has no schema");
            }
        }
    }

    private static void collectMissingRequired(String name, JsonNode schema, JsonNode schemas, Set<String> offenders) {
        Set<String> required = new LinkedHashSet<>();
        for (JsonNode field : schema.path("required")) {
            required.add(field.asString());
        }
        JsonNode properties = schema.path("properties");
        for (String property : properties.propertyNames()) {
            boolean nullable = allowsNull(properties.path(property), schemas);
            if (!nullable && !required.contains(property)) {
                offenders.add(name + "." + property);
            }
        }
    }

    private static void collectErrorCodeOffenders(
            ContractOperation operation, @Nullable HandlerMethod handler, List<String> offenders) {
        String label = operation.method() + " " + operation.path();
        if (handler == null) {
            offenders.add(label + " has no controller method");
            return;
        }
        JsonNode responses = operation.operation().path("responses");
        if (responses.has("429")) {
            offenders.add(label + " documents a 429 although no limiter exists");
        }
        boolean safe = SAFE_METHODS.contains(operation.method());
        if (!safe && !responses.has("403")) {
            offenders.add(label + " does not document the CSRF rejection");
        }
        if (safe && responses.has("403")) {
            offenders.add(label + " documents the CSRF rejection of a safe method");
        }
        // The 401 of a public operation is a promise of the operation itself, so only the
        // behavioural test above may decide whether the contract documents it.
        if (!handler.hasMethodAnnotation(PublicEndpoint.class) && !responses.has("401")) {
            offenders.add(label + " does not document the missing session");
        }
    }

    private static List<String> successCodes(JsonNode responses) {
        List<String> codes = new ArrayList<>();
        for (String code : responses.propertyNames()) {
            boolean statusCode = code.length() == 3 && code.chars().allMatch(Character::isDigit);
            if (statusCode && code.charAt(0) == '2') {
                codes.add(code);
            }
        }
        return codes;
    }

    private static boolean isVoid(HandlerMethod handler) {
        return handler.getMethod().getReturnType() == void.class;
    }

    private List<ContractOperation> allOperations() throws Exception {
        JsonNode paths = MAPPER.readTree(generatedContract()).path("paths");
        return ContractOperations.read(paths);
    }

    private static void updateContract(Path contract, String generated) throws Exception {
        Path directory = Objects.requireNonNull(contract.getParent());
        Files.createDirectories(directory);
        Files.writeString(contract, generated);
    }

    private static Set<String> supportedLanguages() {
        return Arrays.stream(Language.values())
                .map(Language::name)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    /** Whether a JSON value {@code null} validates against the schema, following refs and compositions. */
    private static boolean allowsNull(JsonNode schema, JsonNode schemas) {
        if (schema.has("$ref")) {
            String reference = schema.path("$ref").asString();
            if (!reference.startsWith(SCHEMA_REF_PREFIX)) {
                return false;
            }
            String name = reference.substring(SCHEMA_REF_PREFIX.length());
            JsonNode referenced = schemas.path(name);
            return allowsNull(referenced, schemas);
        }
        JsonNode allOf = schema.path("allOf");
        if (allOf.isArray()) {
            for (JsonNode branch : allOf) {
                if (!allowsNull(branch, schemas)) {
                    return false;
                }
            }
        }
        JsonNode alternatives = schema.has("oneOf") ? schema.path("oneOf") : schema.path("anyOf");
        if (alternatives.isArray()) {
            boolean allows = false;
            for (JsonNode branch : alternatives) {
                if (allowsNull(branch, schemas)) {
                    allows = true;
                    break;
                }
            }
            if (!allows) {
                return false;
            }
        }
        JsonNode enumeration = schema.path("enum");
        if (enumeration.isArray()) {
            boolean includesNull = false;
            for (JsonNode value : enumeration) {
                if (value.isNull()) {
                    includesNull = true;
                    break;
                }
            }
            if (!includesNull) {
                return false;
            }
        }
        JsonNode type = schema.path("type");
        if (type.isArray()) {
            for (JsonNode value : type) {
                if ("null".equals(value.asString())) {
                    return true;
                }
            }
            return false;
        }
        return !type.isTextual() || "null".equals(type.asString());
    }

    /** The enum values of the non-null alternative of a nullable enum schema, empty when there is none. */
    private static JsonNode nonNullEnum(JsonNode schema, JsonNode schemas) {
        JsonNode enumeration = schema.path("enum");
        if (!enumeration.isArray()) {
            for (JsonNode branch : schema.path("oneOf")) {
                JsonNode candidate = branch;
                if (branch.has("$ref")) {
                    String reference = branch.path("$ref").asString();
                    String name = reference.substring(SCHEMA_REF_PREFIX.length());
                    candidate = schemas.path(name);
                }
                if (candidate.path("enum").isArray()) {
                    enumeration = candidate.path("enum");
                    break;
                }
            }
        }
        List<JsonNode> values = new ArrayList<>();
        for (JsonNode value : enumeration) {
            if (!value.isNull()) {
                values.add(value);
            }
        }
        return MAPPER.valueToTree(values);
    }

    private JsonNode generatedSchemas() throws Exception {
        return MAPPER.readTree(generatedContract()).path("components").path("schemas");
    }

    private String generatedContract() throws Exception {
        MvcResult result = docsMockMvc.perform(get(DOCS_PATH)).andReturn();
        int status = result.getResponse().getStatus();
        assertThat(status).isEqualTo(200);
        String body = result.getResponse().getContentAsString();
        Object document = MAPPER.readValue(body, Object.class);
        String formatted = MAPPER.writerWithDefaultPrettyPrinter().writeValueAsString(document);
        return formatted.replace("\r\n", "\n") + "\n";
    }
}
