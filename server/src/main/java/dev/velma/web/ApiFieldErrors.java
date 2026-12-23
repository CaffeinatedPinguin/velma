package dev.velma.web;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Path;
import java.lang.annotation.Annotation;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.jspecify.annotations.Nullable;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;

/** Turns Bean Validation failures into the {@code errors[]} entries of an error body. */
final class ApiFieldErrors {

    private static final String DEFAULT_CODE = CommonError.BAD_REQUEST.getCode();

    private static final Set<String> PARAM_NAMES =
            Set.of("min", "max", "value", "regexp", "inclusive", "integer", "fraction");

    private ApiFieldErrors() {}

    static List<ApiFieldError> of(MethodArgumentNotValidException exception) {
        List<ApiFieldError> errors = new ArrayList<>();
        for (FieldError fieldError : exception.getBindingResult().getFieldErrors()) {
            errors.add(fieldError(fieldError));
        }

        return errors;
    }

    static List<ApiFieldError> of(ConstraintViolationException exception) {
        Set<ConstraintViolation<?>> violations = exception.getConstraintViolations();
        List<ApiFieldError> errors = new ArrayList<>(violations.size());
        for (ConstraintViolation<?> violation : violations) {
            errors.add(fieldError(violation));
        }

        return errors;
    }

    private static ApiFieldError fieldError(FieldError error) {
        @Nullable String code = error.getCode();
        String fieldCode = code == null ? DEFAULT_CODE : code;
        String pointer = pointerOf(error.getField());

        return new ApiFieldError(pointer, snakeCase(fieldCode), paramsOf(error));
    }

    private static ApiFieldError fieldError(ConstraintViolation<?> violation) {
        Class<? extends Annotation> annotationType =
                violation.getConstraintDescriptor().getAnnotation().annotationType();

        String pointer = pointerOf(violation.getPropertyPath());
        return new ApiFieldError(pointer, codeOf(annotationType), paramsOf(violation));
    }

    /** The wire code of one constraint annotation; the single place the naming convention lives. */
    static String codeOf(Class<? extends Annotation> annotationType) {
        String name = annotationType.getName();
        String simpleName = name.substring(name.lastIndexOf('.') + 1);

        return snakeCase(simpleName);
    }

    private static Map<String, Object> paramsOf(FieldError error) {
        @Nullable ConstraintViolation<?> violation = error.unwrap(ConstraintViolation.class);
        if (violation == null) {
            return Map.of();
        }

        return paramsOf(violation);
    }

    private static Map<String, Object> paramsOf(ConstraintViolation<?> violation) {
        Map<String, Object> attributes = violation.getConstraintDescriptor().getAttributes();
        Map<String, Object> params = new LinkedHashMap<>();
        for (Map.Entry<String, Object> attribute : attributes.entrySet()) {
            if (PARAM_NAMES.contains(attribute.getKey())) {
                params.put(attribute.getKey(), attribute.getValue());
            }
        }

        return params;
    }

    private static String pointerOf(String path) {
        if (path.isEmpty()) {
            return "";
        }

        StringBuilder pointer = new StringBuilder();
        for (String segment : segments(path)) {
            pointer.append('/').append(escape(segment));
        }

        return pointer.toString();
    }

    private static String pointerOf(Path path) {
        return pointerOf(path.toString());
    }

    private static List<String> segments(String path) {
        List<String> segments = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        int index = 0;
        while (index < path.length()) {
            char character = path.charAt(index);
            if (character == '.') {
                addSegment(segments, current);
            } else if (character == '[') {
                addSegment(segments, current);
                int close = path.indexOf(']', index);
                String segment = path.substring(index + 1, close);
                segments.add(stripQuotes(segment));
                index = close;
            } else {
                current.append(character);
            }

            index++;
        }

        addSegment(segments, current);
        return segments;
    }

    private static void addSegment(List<String> segments, StringBuilder current) {
        if (current.length() > 0) {
            segments.add(current.toString());
            current.setLength(0);
        }
    }

    private static String stripQuotes(String value) {
        boolean quoted = value.length() >= 2 && value.charAt(0) == '\'' && value.charAt(value.length() - 1) == '\'';
        if (quoted) {
            return value.substring(1, value.length() - 1);
        }

        return value;
    }

    private static String escape(String segment) {
        return segment.replace("~", "~0").replace("/", "~1");
    }

    private static String snakeCase(String value) {
        return value.replaceAll("([a-z0-9])([A-Z])", "$1_$2").toLowerCase(Locale.ROOT);
    }
}
