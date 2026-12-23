package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import dev.velma.tasks.ViolatingTaskModel;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/**
 * Proves that the domain rules of {@link ArchitectureTest} run against real classes: a rule whose
 * selection is empty passes only when it allows an empty selection, and the two domain rules no
 * longer do.
 */
@Tag("guard")
class ArchitectureRuleCoverageTest {

    private static final JavaClasses VIOLATING_CLASSES =
            new ClassFileImporter().importClasses(ViolatingTaskModel.class);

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
