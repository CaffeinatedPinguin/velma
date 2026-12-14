package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.testsupport.ContractFile;
import fixtures.errors.TestError;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

@Tag("guard")
class ErrorCodeContractTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @Test
    void theContractListsEveryProductionErrorCode() throws Exception {
        // given
        String contract = Files.readString(ContractFile.path());
        List<String> documented = documentedCodes(contract);

        // when
        List<String> produced = ErrorCodes.wireCodes();

        // then
        assertThat(documented).containsExactlyInAnyOrderElementsOf(produced);
    }

    @Test
    void aNewErrorCodeEnumJoinsTheWireSet() {
        // when
        List<String> codes = ErrorCodes.wireCodes(List.of(TestError.class));

        // then
        assertThat(codes).containsExactlyInAnyOrder(TestError.TEST_CODE.getCode(), TestError.TEST_CONSTRAINT.getCode());
    }

    private static List<String> documentedCodes(String contract) throws Exception {
        JsonNode document = MAPPER.readTree(contract);
        JsonNode codes = document.path("components")
                .path("schemas")
                .path(OpenApiSchemas.EXCEPTION_NAME)
                .path("properties")
                .path("code")
                .path("enum");
        List<String> documented = new ArrayList<>();
        codes.forEach(node -> documented.add(node.asString()));
        return documented;
    }
}
