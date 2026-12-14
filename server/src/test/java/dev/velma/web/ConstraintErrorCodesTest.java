package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import fixtures.errors.TestError;
import jakarta.validation.Constraint;
import java.lang.annotation.Annotation;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/** Keeps every Bean Validation constraint mapped to one wire code of the ErrorCode catalog. */
@Tag("guard")
class ConstraintErrorCodesTest {

    private static final JavaClasses PRODUCTION = new ClassFileImporter()
            .withImportOption(new ImportOption.DoNotIncludeTests())
            .importPackages("dev.velma");

    @Test
    void everyProductionConstraintMapsToAnErrorCode() {
        // given
        List<JavaClass> constraints = constraints(PRODUCTION);
        Set<String> codes = errorCodes(PRODUCTION);

        // when
        List<String> missingCodes = constraints.stream()
                .map(ConstraintErrorCodesTest::wireCode)
                .filter(code -> !codes.contains(code))
                .toList();

        // then
        assertThat(missingCodes).isEmpty();
    }

    @Test
    void aConstraintFixtureMapsToItsWireCode() {
        // given
        String fixtureCode = ApiFieldErrors.codeOf(TestConstraint.class);

        // when
        List<String> codes = ErrorCodes.wireCodes(List.of(TestError.class));

        // then
        assertThat(codes).contains(fixtureCode);
    }

    private static List<JavaClass> constraints(JavaClasses classes) {
        return classes.stream()
                .filter(javaClass -> javaClass.isAnnotatedWith(Constraint.class.getName()))
                .toList();
    }

    private static Set<String> errorCodes(JavaClasses classes) {
        return classes.stream()
                .filter(javaClass -> javaClass.isAssignableTo(ErrorCode.class))
                .filter(JavaClass::isEnum)
                .map(JavaClass::reflect)
                .flatMap(ConstraintErrorCodesTest::enumCodes)
                .map(ErrorCode::getCode)
                .collect(Collectors.toSet());
    }

    private static Stream<ErrorCode> enumCodes(Class<?> type) {
        Object[] constants = Objects.requireNonNull(type.getEnumConstants());
        return Arrays.stream(constants).map(ErrorCode.class::cast);
    }

    private static String wireCode(JavaClass constraint) {
        Class<?> type = constraint.reflect();
        return ApiFieldErrors.codeOf(type.asSubclass(Annotation.class));
    }
}
