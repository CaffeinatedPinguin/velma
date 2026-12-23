package dev.velma.web;

import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import tools.jackson.databind.exc.PropertyBindingException;

/** The single place that renders every HTTP error as an RFC 9457 error body. */
@Slf4j
@RestControllerAdvice
class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    @Override
    protected ResponseEntity<Object> createResponseEntity(
            @Nullable Object body, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        ProblemDetail detail = body instanceof ProblemDetail existing ? existing : ProblemDetail.forStatus(status);
        CommonError error = CommonError.forStatus(status);
        ApiExceptionBodies.apply(detail, error);

        return super.createResponseEntity(detail, headers, status, request);
    }

    @Override
    protected @Nullable ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException exception, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        ProblemDetail detail = ApiExceptionBodies.of(CommonError.VALIDATION_FAILED, ApiFieldErrors.of(exception));
        log.debug("Rejected a request body: {} field errors.", exception.getErrorCount());

        return customResponse(detail, headers, status);
    }

    @Override
    protected @Nullable ResponseEntity<Object> handleHttpMessageNotReadable(
            HttpMessageNotReadableException exception, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        ErrorCode error = isUnknownField(exception) ? CommonError.UNKNOWN_FIELD : CommonError.INVALID_BODY;
        log.debug("Rejected an unreadable request body: {}.", error.getCode());

        return customResponse(ApiExceptionBodies.of(error), headers, status);
    }

    @ExceptionHandler(ApiException.class)
    ResponseEntity<ProblemDetail> apiException(ApiException exception) {
        ErrorCode error = exception.getErrorCode();
        ProblemDetail detail = ApiExceptionBodies.of(error, exception.getFieldErrors());
        HttpStatus status = error.getStatus();
        log.debug("Rejected a request with {} ({}).", error.getCode(), status.value());

        return errorResponse(error.getStatus(), detail);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    ResponseEntity<ProblemDetail> constraintViolation(ConstraintViolationException exception) {
        ProblemDetail detail = ApiExceptionBodies.of(CommonError.VALIDATION_FAILED, ApiFieldErrors.of(exception));
        int violations = exception.getConstraintViolations().size();
        log.debug("Rejected a request: {} constraint violations.", violations);

        return errorResponse(CommonError.VALIDATION_FAILED.getStatus(), detail);
    }

    @ExceptionHandler(AccessDeniedException.class)
    ProblemDetail forbidden() {
        log.debug("Rejected a request: access denied.");
        return ApiExceptionBodies.of(CommonError.FORBIDDEN);
    }

    @ExceptionHandler(AuthenticationException.class)
    ProblemDetail unauthenticated() {
        log.debug("Rejected a request: not authenticated.");
        return ApiExceptionBodies.of(CommonError.UNAUTHENTICATED);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ProblemDetail> unexpected(Exception exception) {
        log.error("unexpected request failure", exception);
        ErrorCode error = CommonError.INTERNAL_ERROR;

        return errorResponse(error.getStatus(), ApiExceptionBodies.of(error));
    }

    private static boolean isUnknownField(HttpMessageNotReadableException exception) {
        return exception.getMostSpecificCause() instanceof PropertyBindingException;
    }

    private static ResponseEntity<Object> customResponse(
            ProblemDetail detail, HttpHeaders headers, HttpStatusCode status) {
        return ResponseEntity.status(status)
                .headers(headers)
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(detail);
    }

    private static ResponseEntity<ProblemDetail> errorResponse(HttpStatus status, ProblemDetail detail) {
        return ResponseEntity.status(status)
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(detail);
    }
}
