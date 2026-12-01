package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class ErrorCodeWireFormatTest {

    private static final JavaClasses CLASSES = new ClassFileImporter()
            .withImportOption(new ImportOption.DoNotIncludeTests())
            .importPackages("dev.velma");

    @Test
    void everyErrorCodeIsWrittenInUpperSnakeCase() {
        // given
        List<ErrorCode> codes = errorCodes();

        // when
        List<String> malformed = new ArrayList<>();
        for (ErrorCode code : codes) {
            if (!code.name().matches("[A-Z][A-Z0-9_]*")) {
                malformed.add(code.name());
            }
        }

        // then
        assertThat(malformed).isEmpty();
        assertThat(codes).contains(CommonError.INVALID_SORT, CommonError.UNKNOWN_FIELD);
    }

    @Test
    void everyWireCodeIsDefinedOnce() {
        // given
        List<ErrorCode> codes = errorCodes();
        Map<String, Long> counts = new HashMap<>();

        // when
        for (ErrorCode code : codes) {
            counts.merge(code.getCode(), 1L, Long::sum);
        }

        // then
        assertThat(counts)
                .allSatisfy((code, count) -> assertThat(count).as(code).isEqualTo(1L));
    }

    @Test
    void commonErrorCodesKeepTheirWireValues() {
        // when
        // then
        assertCode(CommonError.VALIDATION_FAILED, "validation_failed", HttpStatus.BAD_REQUEST);
        assertCode(CommonError.INVALID_BODY, "invalid_body", HttpStatus.BAD_REQUEST);
        assertCode(CommonError.UNKNOWN_FIELD, "unknown_field", HttpStatus.BAD_REQUEST);
        assertCode(CommonError.INVALID_SORT, "invalid_sort", HttpStatus.BAD_REQUEST);
        assertCode(CommonError.NOT_FOUND, "not_found", HttpStatus.NOT_FOUND);
        assertCode(CommonError.VERSION_CONFLICT, "version_conflict", HttpStatus.CONFLICT);
        assertCode(CommonError.PAYLOAD_TOO_LARGE, "payload_too_large", HttpStatus.CONTENT_TOO_LARGE);
        assertCode(CommonError.TOO_MANY_REQUESTS, "too_many_requests", HttpStatus.TOO_MANY_REQUESTS);
        assertCode(CommonError.INTERNAL_ERROR, "internal_error", HttpStatus.INTERNAL_SERVER_ERROR);
    }

    private static List<ErrorCode> errorCodes() {
        List<ErrorCode> codes = new ArrayList<>();
        for (JavaClass javaClass : CLASSES) {
            boolean errorEnum = javaClass.isEnum() && javaClass.isAssignableTo(ErrorCode.class);
            if (errorEnum) {
                addConstants(codes, javaClass);
            }
        }
        return codes;
    }

    private static void addConstants(List<ErrorCode> codes, JavaClass javaClass) {
        Object[] constants = javaClass.reflect().getEnumConstants();
        if (constants != null) {
            for (Object constant : constants) {
                codes.add((ErrorCode) constant);
            }
        }
    }

    private static void assertCode(ErrorCode error, String wireValue, HttpStatus status) {
        String lowerName = error.name().toLowerCase(Locale.ROOT);
        assertThat(error.getCode()).isEqualTo(wireValue);
        assertThat(lowerName).isEqualTo(wireValue);
        assertThat(error.getStatus()).isEqualTo(status);
        assertThat(error.getDetail()).isNotBlank();
        assertThat(error.getDetail()).endsWith(".");
    }
}
