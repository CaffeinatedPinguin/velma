package dev.velma.web;

import io.swagger.v3.oas.models.media.ArraySchema;
import io.swagger.v3.oas.models.media.IntegerSchema;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import java.util.List;

/** Builds the shared error schemas of the public contract. */
final class OpenApiSchemas {

    static final String EXCEPTION_NAME = "ApiException";

    static final String FIELD_ERROR_NAME = "ApiFieldError";

    private static final String PARAMS = "params";

    private OpenApiSchemas() {}

    static Schema<?> exceptionSchema(List<String> codes) {
        ArraySchema errors = new ArraySchema();
        errors.setItems(fieldErrorSchema());
        StringSchema code = new StringSchema();
        code.setEnum(codes);
        ObjectSchema schema = new ObjectSchema();
        schema.addProperty("type", new StringSchema().format("uri"));
        schema.addProperty("title", new StringSchema());
        schema.addProperty("status", new IntegerSchema().format("int32"));
        schema.addProperty("detail", new StringSchema());
        schema.addProperty("instance", new StringSchema().format("uri"));
        schema.addProperty(PARAMS, paramsSchema());
        schema.addProperty("code", code);
        schema.addProperty("errors", errors);
        schema.setRequired(List.of("type", "title", "status", "detail", "code", "errors"));

        return schema;
    }

    static Schema<?> fieldErrorSchema() {
        ObjectSchema schema = new ObjectSchema();
        schema.addProperty("pointer", new StringSchema());
        schema.addProperty("code", new StringSchema());
        schema.addProperty(PARAMS, paramsSchema());
        schema.setRequired(List.of("pointer", "code", PARAMS));

        return schema;
    }

    private static Schema<?> paramsSchema() {
        return new ObjectSchema().additionalProperties(true);
    }
}
