package dev.velma.files.internal;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.PersonId;
import dev.velma.testsupport.PostgresIntegrationTest;
import dev.velma.testsupport.QueryCountingDataSource;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;

/** A new entity with an application-assigned id is inserted, not merged through a SELECT. */
class StoredFilePersistenceTest extends PostgresIntegrationTest {

    @Test
    void savingANewEntityInsertsWithoutASelectAndTheFlagFollowsSaveAndRead() {
        // given
        StoredFileRepository files = bean(StoredFileRepository.class);
        StoredFileDraft draft = new StoredFileDraft(
                new PersonId(UUID.randomUUID()), "scan.png", "image/png", 8, "sha256", UUID.randomUUID());

        StoredFileEntity entity = new StoredFileEntity(draft);
        QueryCountingDataSource counting = countingDataSource();
        assertThat(entity.isNew()).isTrue();
        counting.reset();
        // when
        files.saveAndFlush(entity);
        // then
        assertThat(counting.selectCount("stored_file")).isZero();
        assertThat(entity.isNew()).isFalse();
        StoredFileEntity read = files.findById(entity.getId()).orElseThrow();
        assertThat(read.isNew()).isFalse();
    }

    private QueryCountingDataSource countingDataSource() {
        return (QueryCountingDataSource) bean(DataSource.class);
    }
}
