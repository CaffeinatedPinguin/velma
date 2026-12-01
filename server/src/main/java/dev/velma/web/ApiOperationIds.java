package dev.velma.web;

import io.swagger.v3.oas.models.Operation;
import java.lang.reflect.Method;
import java.util.Optional;
import org.springdoc.core.customizers.GlobalOperationCustomizer;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.web.method.HandlerMethod;

/** Copies the stable operation id from the endpoint's {@code *Operation} meta-annotation. */
final class OpenApiOperationIds implements GlobalOperationCustomizer {

    @Override
    public Operation customize(Operation operation, HandlerMethod handlerMethod) {
        Method method = handlerMethod.getMethod();
        Optional<io.swagger.v3.oas.annotations.Operation> annotation = Optional.ofNullable(
                AnnotatedElementUtils.findMergedAnnotation(method, io.swagger.v3.oas.annotations.Operation.class));
        if (annotation.isPresent()) {
            String operationId = annotation.get().operationId();
            if (!operationId.isBlank()) {
                operation.setOperationId(operationId);
            }
        }
        return operation;
    }
}
