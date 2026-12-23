package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("guard")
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
}
