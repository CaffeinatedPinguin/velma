package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.lang.ArchRule;
import dev.velma.tasks.ViolatingTaskModel;
import java.util.List;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/**
 * Proves that the domain rules of {@link ArchitectureTest} run against real classes: a rule whose
 * selection is empty passes only when it allows an empty selection, and the two domain rules no
 * longer do. The task model lives in the main package {@code dev.velma.tasks}, not in
 * {@code dev.velma.tasks.domain}, so a rule aimed only at {@code ..domain..} would check nothing
 * there.
 */
@Tag("guard")
class ArchitectureRuleCoverageTest {

    private static final JavaClasses PRODUCTION_CLASSES = new ClassFileImporter()
            .withImportOption(new ImportOption.DoNotIncludeTests())
            .importPackages("dev.velma");

    private static final JavaClasses VIOLATING_CLASSES =
            new ClassFileImporter().importClasses(ViolatingTaskModel.class);

    @Test
    void theDomainSelectionCoversTheTasksModelIncludingNestedTypes() {
        // when
        List<String> domainClasses = PRODUCTION_CLASSES.stream()
                .filter(ArchitectureTest.DOMAIN_CLASSES)
                .map(JavaClass::getName)
                .toList();

        // then
        assertThat(domainClasses)
                .contains(
                        "dev.velma.tasks.Recurrence",
                        "dev.velma.tasks.TaskSchedule",
                        "dev.velma.tasks.TaskSchedule$Fields",
                        "dev.velma.tasks.Task",
                        "dev.velma.tasks.TaskReminder",
                        "dev.velma.notes.Note",
                        "dev.velma.tags.Tag")
                .doesNotContain("dev.velma.tasks.TaskService", "dev.velma.tasks.TaskError");
    }

    @Test
    void theDomainRulesEvaluateOverTheProductionClasses() {
        // when
        ArchRule springRule = ArchitectureTest.domainDoesNotDependOnSpring;
        ArchRule jpaRule = ArchitectureTest.domainDoesNotDependOnJpa;

        // then
        assertThatCode(() -> springRule.check(PRODUCTION_CLASSES)).doesNotThrowAnyException();
        assertThatCode(() -> jpaRule.check(PRODUCTION_CLASSES)).doesNotThrowAnyException();
    }

    @Test
    void theDomainRulesRejectAModuleModelTypeWithSpringOrJpaDependencies() {
        // when
        JavaClass violating = VIOLATING_CLASSES.get(ViolatingTaskModel.class.getName());

        // then
        assertThat(ArchitectureTest.DOMAIN_CLASSES.test(violating)).isTrue();
        assertThatThrownBy(() -> ArchitectureTest.domainDoesNotDependOnSpring.check(VIOLATING_CLASSES))
                .isInstanceOf(AssertionError.class)
                .hasMessageContaining("ViolatingTaskModel");
        assertThatThrownBy(() -> ArchitectureTest.domainDoesNotDependOnJpa.check(VIOLATING_CLASSES))
                .isInstanceOf(AssertionError.class)
                .hasMessageContaining("ViolatingTaskModel");
    }
}
