package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.velma.identity.profile.Language;
import dev.velma.testsupport.ContractFile;
import dev.velma.testsupport.PostgresIntegrationTest;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.SerializationFeature;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "springdoc.api-docs.enabled=true")
class OpenApiContractTest extends PostgresIntegrationTest {

    private static final String DOCS_PATH = "/v3/api-docs/public";

    private static final List<String> HTTP_METHODS =
            List.of("get", "put", "post", "delete", "patch", "head", "options", "trace");

    private static final String SCHEMA_REF_PREFIX = "#/components/schemas/";

    private static final String ERROR_SCHEMA_REF = SCHEMA_REF_PREFIX + OpenApiSchemas.EXCEPTION_NAME;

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
    void everyOperationHasAnOperationIdAndErrorResponses() throws Exception {
        // given
        JsonNode paths = MAPPER.readTree(generatedContract()).path("paths");
        Set<String> operationIds = new LinkedHashSet<>();
        int operationCount = 0;

        // when
        for (String path : paths.propertyNames()) {
            JsonNode pathItem = paths.path(path);
            for (String method : HTTP_METHODS) {
                JsonNode operation = pathItem.path(method);
                if (!operation.isMissingNode()) {
                    operationCount++;
                    collectOperation(path, method, operation, operationIds);
                }
            }
        }

        // then
        assertThat(operationIds).hasSize(operationCount);
    }

    private static void collectOperation(String path, String method, JsonNode operation, Set<String> operationIds) {
        String operationId = operation.path("operationId").asString();
        String label = method + " " + path;
        assertThat(operationId).as(label).isNotBlank();
        operationIds.add(operationId);
        JsonNode responses = operation.path("responses");
        assertThat(hasErrorResponse(responses)).as(label).isTrue();
        for (String code : responses.propertyNames()) {
            assertErrorMediaType(path, method, code, responses.path(code));
        }
    }

    private static boolean hasErrorResponse(JsonNode responses) {
        for (String code : responses.propertyNames()) {
            if (isErrorCode(code)) {
                return true;
            }
        }
        return false;
    }

    private static void assertErrorMediaType(String path, String method, String code, JsonNode response) {
        if (!isErrorCode(code)) {
            return;
        }
        JsonNode content = response.path("content");
        JsonNode problem = content.path(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        String reference = problem.path("schema").path("$ref").asString();
        assertThat(reference).as(method + " " + path + " " + code).isEqualTo(ERROR_SCHEMA_REF);
    }

    private static boolean isErrorCode(String code) {
        if (code.length() != 3 || !code.chars().allMatch(Character::isDigit)) {
            return false;
        }
        int value = Integer.parseInt(code);
        return value >= 400;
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
