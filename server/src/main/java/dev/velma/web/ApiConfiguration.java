package dev.velma.web;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Paths;
import io.swagger.v3.oas.models.info.Info;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.springdoc.core.customizers.GlobalOperationCustomizer;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Registers the public OpenAPI group generated from the controllers and the shared schemas. */
@Configuration(proxyBeanMethods = false)
class ApiConfiguration {

    private static final String GROUP = "public";

    private static final String TITLE = "velma API";

    private static final String VERSION = "v1";

    private static final String ERROR_SCHEMA_REF = "#/components/schemas/" + ApiExceptionSchema.EXCEPTION_NAME;

    @Bean
    GroupedOpenApi publicApi(List<ErrorCodeSet> errorCodeSets) {
        List<String> codes = errorCodeValues(errorCodeSets);
        return GroupedOpenApi.builder()
                .group(GROUP)
                .packagesToScan("dev.velma")
                .pathsToMatch("/api/**")
                .addOpenApiCustomizer(openApi -> documentPublicApi(openApi, codes))
                .build();
    }

    @Bean
    GlobalOperationCustomizer errorResponses() {
        return new OpenApiErrorResponses(ERROR_SCHEMA_REF);
    }

    @Bean
    GlobalOperationCustomizer stableOperationIds() {
        return new OpenApiOperationIds();
    }

    private static void documentPublicApi(OpenAPI openApi, List<String> codes) {
        Info info = new Info().title(TITLE).version(VERSION);
        openApi.setInfo(info);
        if (openApi.getPaths() == null) {
            openApi.setPaths(new Paths());
        }
        Components components = openApi.getComponents();
        if (components == null) {
            components = new Components();
        }
        components.addSchemas(ApiExceptionSchema.EXCEPTION_NAME, ApiExceptionSchema.exceptionSchema(codes));
        components.addSchemas(ApiExceptionSchema.FIELD_ERROR_NAME, ApiExceptionSchema.fieldErrorSchema());
        components.addSchemas(ApiExceptionSchema.PAGE_RESPONSE_NAME, ApiExceptionSchema.pageResponseSchema());
        openApi.setComponents(components);
    }

    private static List<String> errorCodeValues(List<ErrorCodeSet> errorCodeSets) {
        Set<String> codes = new LinkedHashSet<>();
        for (CommonError error : CommonError.values()) {
            codes.add(error.getCode());
        }
        for (ErrorCodeSet errorCodeSet : errorCodeSets) {
            for (ErrorCode error : errorCodeSet.codes()) {
                codes.add(error.getCode());
            }
        }
        return List.copyOf(codes);
    }
}
