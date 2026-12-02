package dev.velma.identity.web;

import dev.velma.identity.Language;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springdoc.core.customizers.GlobalOpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Publishes the profile response fields that may be null so the whole schema accepts null (OAS 3.1). */
@Configuration(proxyBeanMethods = false)
class ProfileOpenApiConfiguration {

    private static final String LANGUAGE_SCHEMA = "Language";

    private static final String LANGUAGE_RESPONSE = "LanguageResponse";

    private static final String TIME_ZONE_RESPONSE = "TimeZoneResponse";

    private static final String LANGUAGE_PROPERTY = "language";

    private static final String ZONE_PROPERTY = "zone";

    private static final String NULL_TYPE = "null";

    @Bean
    GlobalOpenApiCustomizer nullableProfileFields() {
        return ProfileOpenApiConfiguration::makeNullableProfileFields;
    }

    private static void makeNullableProfileFields(OpenAPI openApi) {
        Components components = openApi.getComponents();
        if (components == null) {
            components = new Components();
            openApi.setComponents(components);
        }
        List<String> languages =
                Arrays.stream(Language.values()).map(Enum::name).toList();
        StringSchema language = new StringSchema();
        language.setEnum(languages);
        components.addSchemas(LANGUAGE_SCHEMA, language);
        Map<String, Schema> schemas = components.getSchemas();
        if (schemas == null) {
            return;
        }
        nullableProperty(schemas, LANGUAGE_RESPONSE, LANGUAGE_PROPERTY, reference(LANGUAGE_SCHEMA));
        nullableProperty(schemas, TIME_ZONE_RESPONSE, ZONE_PROPERTY, new StringSchema());
    }

    private static Schema<?> reference(String schema) {
        return new Schema<>().$ref(Components.COMPONENTS_SCHEMAS_REF + schema);
    }

    private static void nullableProperty(
            Map<String, Schema> schemas, String schemaName, String propertyName, Schema<?> value) {
        Schema<?> schema = schemas.get(schemaName);
        if (schema == null) {
            return;
        }
        Map<String, Schema> properties = schema.getProperties();
        if (properties != null) {
            replaceProperty(properties, propertyName, value);
        }
    }

    private static void replaceProperty(Map<String, Schema> properties, String propertyName, Schema<?> value) {
        Schema existing = properties.get(propertyName);
        Schema<?> nullSchema = new Schema<>().types(Set.of(NULL_TYPE));
        Schema<?> nullable = new Schema<>().addAnyOfItem(value).addAnyOfItem(nullSchema);
        if (existing != null) {
            nullable.setDescription(existing.getDescription());
        }
        properties.put(propertyName, nullable);
    }
}
