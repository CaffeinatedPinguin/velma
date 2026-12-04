package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;

import io.swagger.v3.oas.models.Operation;
import java.lang.reflect.Method;
import org.junit.jupiter.api.Test;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.method.HandlerMethod;

class OpenApiErrorResponsesTest {

    private static final String ERROR_SCHEMA_REF = "#/components/schemas/ApiException";

    private final OpenApiErrorResponses responses = new OpenApiErrorResponses(ERROR_SCHEMA_REF);

    @Test
    void aMergedGetMappingDocumentsNoForbiddenAnswer() throws Exception {
        // when
        Operation operation = responses.customize(new Operation(), handler("mergedGet"));

        // then
        assertThat(operation.getResponses()).containsKey("401").doesNotContainKey("403");
    }

    @Test
    void aMergedPostMappingDocumentsTheForbiddenAnswer() throws Exception {
        // when
        Operation operation = responses.customize(new Operation(), handler("mergedPost"));

        // then
        assertThat(operation.getResponses()).containsKey("403");
    }

    @Test
    void aMappingWithoutAMethodDocumentsTheForbiddenAnswer() throws Exception {
        // when
        Operation operation = responses.customize(new Operation(), handler("anyMethod"));

        // then
        assertThat(operation.getResponses()).containsKey("403");
    }

    private static HandlerMethod handler(String name) throws NoSuchMethodException {
        Method method = MergedMappingController.class.getDeclaredMethod(name);
        return new HandlerMethod(new MergedMappingController(), method);
    }

    static final class MergedMappingController {

        @RequestMapping(method = RequestMethod.GET, path = "/test-get")
        void mergedGet() {}

        @RequestMapping(method = RequestMethod.POST, path = "/test-post")
        void mergedPost() {}

        @RequestMapping(path = "/test-any")
        void anyMethod() {}
    }
}
