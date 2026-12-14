package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import dev.velma.tasks.VersionedTaskEntity;
import java.util.List;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import testfixtures.tasks.VersionedTaskEntityFixture;

/** Proves that the tasks entity rule of {@link ArchitectureTest} rejects @Version on a real tasks entity. */
@Tag("guard")
class ArchitectureTaskEntityRuleTest {

    private static final String FIXTURE_PACKAGE = "testfixtures.tasks";

    private static final JavaClasses PRODUCTION_CLASSES = new ClassFileImporter()
            .withImportOption(new ImportOption.DoNotIncludeTests())
            .importPackages("dev.velma");

    private static final JavaClasses NON_ENTITY_CLASSES =
            new ClassFileImporter().importClasses(VersionedTaskEntity.class);

    private static final JavaClasses VERSIONED_ENTITY_CLASSES =
            new ClassFileImporter().importClasses(VersionedTaskEntityFixture.class);

    @Test
    void theTaskEntitySelectionCoversAllTasksEntities() {
        // when
        List<String> entities = PRODUCTION_CLASSES.stream()
                .filter(ArchitectureTest.TASK_ENTITIES)
                .map(JavaClass::getName)
                .toList();

        // then
        assertThat(entities)
                .containsExactlyInAnyOrder(
                        "dev.velma.tasks.internal.TaskEntity",
                        "dev.velma.tasks.internal.TaskListEntity",
                        "dev.velma.tasks.internal.KanbanColumnEntity",
                        "dev.velma.tasks.internal.TaskOccurrenceStatusEntity",
                        "dev.velma.tasks.internal.TaskReminderEntity",
                        "dev.velma.tasks.internal.TaskTagEntity");
        assertThatCode(() -> ArchitectureTest.taskEntitiesDoNotUseVersion.check(PRODUCTION_CLASSES))
                .doesNotThrowAnyException();
    }

    @Test
    void theRuleRejectsATasksEntityWithVersion() {
        // when
        JavaClass violating = VERSIONED_ENTITY_CLASSES.get(VersionedTaskEntityFixture.class.getName());
        boolean selectedByFixturePackage =
                ArchitectureTest.taskModuleEntities(FIXTURE_PACKAGE).test(violating);

        // then
        assertThat(selectedByFixturePackage).isTrue();
        assertThat(ArchitectureTest.TASK_ENTITIES.test(violating)).isFalse();
        assertThatThrownBy(() -> ArchitectureTest.taskEntitiesDoNotUseVersionIn(FIXTURE_PACKAGE)
                        .check(VERSIONED_ENTITY_CLASSES))
                .isInstanceOf(AssertionError.class)
                .hasMessageContaining("VersionedTaskEntityFixture");
    }

    @Test
    void theRuleIgnoresATasksTypeThatIsNotAnEntity() {
        // when
        JavaClass fixture = NON_ENTITY_CLASSES.get(VersionedTaskEntity.class.getName());

        // then
        assertThat(ArchitectureTest.TASK_ENTITIES.test(fixture)).isFalse();
    }
}
