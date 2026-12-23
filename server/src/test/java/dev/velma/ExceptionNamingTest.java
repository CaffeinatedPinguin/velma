package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.domain.JavaField;
import com.tngtech.archunit.core.domain.JavaMethod;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/**
 * Server rule: nobody uses the RFC 9457 wire word "problem" as an identifier; we say
 * {@code ApiException} and {@code ErrorCode} (ADR 0006).
 */
@Tag("guard")
class ExceptionNamingTest {

    private static final String ROOT_PACKAGE = "dev.velma";

    private static final String WIRE_WORD = "problem";

    @Test
    void noServerIdentifierMentionsProblem() {
        // given
        JavaClasses classes = mainClasses();
        List<String> offenders = new ArrayList<>();

        // when
        for (JavaClass javaClass : classes) {
            collectIdentifier(offenders, javaClass.getName());
            String owner = javaClass.getName();
            for (JavaField field : javaClass.getFields()) {
                collectIdentifier(offenders, owner + "#" + field.getName());
            }

            for (JavaMethod method : javaClass.getMethods()) {
                collectIdentifier(offenders, owner + "#" + method.getName());
            }
        }

        // then
        assertThat(offenders).isEmpty();
    }

    private static JavaClasses mainClasses() {
        return new ClassFileImporter()
                .withImportOption(new ImportOption.DoNotIncludeTests())
                .importPackages(ROOT_PACKAGE);
    }

    private static void collectIdentifier(List<String> offenders, String identifier) {
        String normalized = identifier.toLowerCase(Locale.ROOT);
        if (normalized.contains(WIRE_WORD)) {
            offenders.add(identifier);
        }
    }
}
