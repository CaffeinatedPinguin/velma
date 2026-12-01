package dev.velma.web;

import io.swagger.v3.oas.models.media.ArraySchema;
import io.swagger.v3.oas.models.media.IntegerSchema;
import io.swagger.v3.oas.models.media.NumberSchema;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import java.util.List;

/** Builds the shared error and paging schemas of the public contract. */
final class ApiExceptionSchema {

    static final String EXCEPTION_NAME = "ApiException";

    static final String FIELD_ERROR_NAME = "ApiFieldError";

    static final String PAGE_RESPONSE_NAME = "PageResponse";

    private static final String PARAMS = "params";

    private ApiExceptionSchema() {}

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

    static Schema<?> pageResponseSchema() {
        ArraySchema items = new ArraySchema();
        items.setItems(new ObjectSchema().additionalProperties(true));
        ObjectSchema schema = new ObjectSchema();
        schema.addProperty("items", items);
        schema.addProperty("page", new IntegerSchema().format("int32"));
        schema.addProperty("size", new IntegerSchema().format("int32"));
        schema.addProperty("totalElements", new NumberSchema().format("int64"));
        schema.addProperty("totalPages", new IntegerSchema().format("int32"));
        schema.setRequired(List.of("items", "page", "size", "totalElements", "totalPages"));
        return schema;
    }

    private static Schema<?> paramsSchema() {
        return new ObjectSchema().additionalProperties(true);
    }
}
