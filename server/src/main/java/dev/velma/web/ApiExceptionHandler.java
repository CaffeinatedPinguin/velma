package dev.velma.web;

import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** The single place that renders every HTTP error as an RFC 9457 error body. */
@Slf4j
@RestControllerAdvice
class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    private static final int DEFAULT_RETRY_AFTER_SECONDS = 60;

    private static final String UNKNOWN_PROPERTY_EXCEPTION = "UnrecognizedPropertyException";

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
        return customResponse(detail, headers, status);
    }

    @Override
    protected @Nullable ResponseEntity<Object> handleHttpMessageNotReadable(
            HttpMessageNotReadableException exception, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        ErrorCode error = isUnknownField(exception) ? CommonError.UNKNOWN_FIELD : CommonError.INVALID_BODY;
        return customResponse(ApiExceptionBodies.of(error), headers, status);
    }

    @ExceptionHandler(ApiException.class)
    ResponseEntity<ProblemDetail> apiException(ApiException exception) {
        ErrorCode error = exception.getErrorCode();
        ProblemDetail detail = ApiExceptionBodies.of(error, exception.getFieldErrors());
        if (!exception.getParams().isEmpty()) {
            detail.setProperty("params", exception.getParams());
        }
        return errorResponse(error.getStatus(), detail, retryAfter(exception));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    ResponseEntity<ProblemDetail> constraintViolation(ConstraintViolationException exception) {
        ProblemDetail detail = ApiExceptionBodies.of(CommonError.VALIDATION_FAILED, ApiFieldErrors.of(exception));
        return errorResponse(CommonError.VALIDATION_FAILED.getStatus(), detail, null);
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    ResponseEntity<ProblemDetail> versionConflict() {
        ErrorCode error = CommonError.VERSION_CONFLICT;
        return errorResponse(error.getStatus(), ApiExceptionBodies.of(error), null);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ProblemDetail> unexpected(Exception exception) {
        log.error("unexpected request failure", exception);
        ErrorCode error = CommonError.INTERNAL_ERROR;
        return errorResponse(error.getStatus(), ApiExceptionBodies.of(error), null);
    }

    private static @Nullable String retryAfter(ApiException exception) {
        if (exception.getErrorCode().getStatus() != HttpStatus.TOO_MANY_REQUESTS) {
            return null;
        }
        int value = DEFAULT_RETRY_AFTER_SECONDS;
        if (exception instanceof TooManyRequestsException limited) {
            value = limited.getRetryAfterSeconds();
        }
        return Integer.toString(value);
    }

    private static boolean isUnknownField(Throwable exception) {
        @Nullable Throwable current = exception;
        while (current != null) {
            String simpleName = current.getClass().getSimpleName();
            if (UNKNOWN_PROPERTY_EXCEPTION.equals(simpleName)) {
                return true;
            }
            current = current.getCause();
        }
        return false;
    }

    private static ResponseEntity<Object> customResponse(
            ProblemDetail detail, HttpHeaders headers, HttpStatusCode status) {
        return ResponseEntity.status(status)
                .headers(headers)
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(detail);
    }

    private static ResponseEntity<ProblemDetail> errorResponse(
            HttpStatus status, ProblemDetail detail, @Nullable String retryAfter) {
        ResponseEntity.BodyBuilder builder =
                ResponseEntity.status(status).contentType(MediaType.APPLICATION_PROBLEM_JSON);
        if (retryAfter != null) {
            builder = builder.header(HttpHeaders.RETRY_AFTER, retryAfter);
        }
        return builder.body(detail);
    }
}
