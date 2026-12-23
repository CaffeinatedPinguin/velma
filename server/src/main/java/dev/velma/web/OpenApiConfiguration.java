package dev.velma.web;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Paths;
import io.swagger.v3.oas.models.info.Info;
import java.util.List;
import org.springdoc.core.customizers.GlobalOperationCustomizer;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Registers the public OpenAPI group generated from the controllers and the shared schemas. */
@Configuration(proxyBeanMethods = false)
class OpenApiConfiguration {

    private static final String GROUP = "public";

    private static final String TITLE = "velma API";

    private static final String ERROR_SCHEMA_REF = "#/components/schemas/" + OpenApiSchemas.EXCEPTION_NAME;

    @Bean
    GroupedOpenApi publicApi() {
        List<String> codes = ErrorCodes.wireCodes();
        return GroupedOpenApi.builder()
                .group(GROUP)
                .packagesToScan("dev.velma")
                .pathsToMatch(ApiPaths.PREFIX + "/**")
                .addOpenApiCustomizer(openApi -> documentPublicApi(openApi, codes))
                .build();
    }

    @Bean
    GlobalOperationCustomizer errorResponses() {
        return new OpenApiErrorResponses(ERROR_SCHEMA_REF);
    }

    private static void documentPublicApi(OpenAPI openApi, List<String> codes) {
        Info info = new Info().title(TITLE).version(ApiPaths.VERSION);
        openApi.setInfo(info);
        if (openApi.getPaths() == null) {
            openApi.setPaths(new Paths());
        }

        Components components = openApi.getComponents();
        if (components == null) {
            components = new Components();
        }

        components.addSchemas(OpenApiSchemas.EXCEPTION_NAME, OpenApiSchemas.exceptionSchema(codes));
        components.addSchemas(OpenApiSchemas.FIELD_ERROR_NAME, OpenApiSchemas.fieldErrorSchema());
        openApi.setComponents(components);
    }
}
