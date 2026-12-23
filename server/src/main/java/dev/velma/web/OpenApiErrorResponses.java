package dev.velma.web;

import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.responses.ApiResponses;
import java.util.Arrays;
import java.util.Map;
import java.util.Set;
import org.springdoc.core.customizers.GlobalOperationCustomizer;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.http.HttpStatusCode;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.method.HandlerMethod;

/** Documents every error answer of the public contract as one RFC 9457 body. */
public final class OpenApiErrorResponses implements GlobalOperationCustomizer {

    private static final String UNAUTHORIZED = statusCode(CommonError.UNAUTHENTICATED);

    private static final String FORBIDDEN = statusCode(CommonError.FORBIDDEN);

    private static final int STATUS_CODE_LENGTH = 3;

    /** The methods RFC 9110 defines as safe; only unsafe methods carry a CSRF token. */
    private static final Set<RequestMethod> SAFE_METHODS =
            Set.of(RequestMethod.GET, RequestMethod.HEAD, RequestMethod.OPTIONS, RequestMethod.TRACE);

    private final String errorSchemaRef;

    OpenApiErrorResponses(String errorSchemaRef) {
        this.errorSchemaRef = errorSchemaRef;
    }

    @Override
    public Operation customize(Operation operation, HandlerMethod handlerMethod) {
        ApiResponses responses = ensureResponses(operation);
        if (!handlerMethod.hasMethodAnnotation(PublicEndpoint.class)) {
            addMissingError(responses, UNAUTHORIZED, CommonError.UNAUTHENTICATED.getDetail());
        }

        // The user chain protects every unsafe method with CSRF; a safe method never carries a token.
        if (!isSafeMethod(handlerMethod)) {
            addMissingError(responses, FORBIDDEN, CommonError.FORBIDDEN.getDetail());
        }

        for (Map.Entry<String, ApiResponse> response : responses.entrySet()) {
            documentError(response.getKey(), response.getValue());
        }

        return operation;
    }

    /**
     * Reads the methods through the merged {@link RequestMapping}, so a plain
     * {@code @RequestMapping(method = GET)} counts as safe just like {@code @GetMapping}.
     */
    private static boolean isSafeMethod(HandlerMethod handlerMethod) {
        RequestMapping mapping =
                AnnotatedElementUtils.findMergedAnnotation(handlerMethod.getMethod(), RequestMapping.class);

        return mapping != null
                && mapping.method().length > 0
                && Arrays.stream(mapping.method()).allMatch(SAFE_METHODS::contains);
    }

    private static ApiResponses ensureResponses(Operation operation) {
        ApiResponses responses = operation.getResponses();
        if (responses == null) {
            responses = new ApiResponses();
            operation.setResponses(responses);
        }

        return responses;
    }

    private void addMissingError(ApiResponses responses, String code, String description) {
        if (!responses.containsKey(code)) {
            responses.addApiResponse(code, errorResponse(description));
        }
    }

    private void documentError(String code, ApiResponse response) {
        if (isError(code)) {
            response.setContent(errorContent());
        }
    }

    private static boolean isError(String code) {
        if (!isStatusCode(code)) {
            return false;
        }

        HttpStatusCode status = HttpStatusCode.valueOf(Integer.parseInt(code));
        return status.isError();
    }

    private static boolean isStatusCode(String code) {
        return code.length() == STATUS_CODE_LENGTH && code.chars().allMatch(Character::isDigit);
    }

    private static String statusCode(CommonError error) {
        HttpStatusCode status = error.getStatus();
        return String.valueOf(status.value());
    }

    private ApiResponse errorResponse(String description) {
        return new ApiResponse().description(description).content(errorContent());
    }

    private Content errorContent() {
        Schema<?> schema = new Schema<>().$ref(errorSchemaRef);
        MediaType mediaType = new MediaType().schema(schema);
        Content content = new Content();
        content.addMediaType(org.springframework.http.MediaType.APPLICATION_PROBLEM_JSON_VALUE, mediaType);

        return content;
    }
}
