package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.testsupport.PostgresIntegrationTest;
import jakarta.persistence.EntityManagerFactory;
import java.util.List;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import testfixtures.tasks.VersionedTaskEntityFixture;

/** Proves that the ArchUnit fixture outside the scanned modules is not part of the JPA metamodel. */
@Tag("guard")
class TaskEntityFixtureIsolationIntegrationTest extends PostgresIntegrationTest {

    @Test
    void theFixtureIsNotPartOfTheJpaMetamodel() {
        // when
        List<String> entities = bean(EntityManagerFactory.class).getMetamodel().getEntities().stream()
                .map(entity -> entity.getJavaType().getName())
                .toList();

        // then
        assertThat(entities).doesNotContain(VersionedTaskEntityFixture.class.getName());
    }
}
