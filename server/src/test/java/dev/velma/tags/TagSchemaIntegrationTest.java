package dev.velma.tags;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.identity.IdentityLink;
import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.testsupport.PostgresIntegrationTest;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;

/**
 * The schema contract the future assignment tables rely on: a tag is referenceable by its
 * owner-scoped key, and the database enforces that the tag belongs to the person.
 */
class TagSchemaIntegrationTest extends PostgresIntegrationTest {

    private static final String OWNER_TAG_KEY = "tag_person_id_id_uk";

    private static final String PROBE_TABLE = "tag_assignment_probe";

    @Test
    void tagHasAnOwnerScopedKeyAndAcceptsACompositeAssignmentForeignKey() throws Exception {
        // given
        Person owner = bean(PersonService.class)
                .signIn(
                        new IdentityLink("https://issuer.example.com", "tag-schema-" + UUID.randomUUID()),
                        "Tag schema",
                        null);
        Tag tag = bean(TagService.class).create(owner.id(), new TagDraft("Dom", null));
        try (Connection connection = bean(DataSource.class).getConnection()) {
            // when
            List<String> keyColumns = uniqueKeyColumns(connection, OWNER_TAG_KEY);
            createProbeTable(connection);
            insertProbeRow(connection, owner.id(), tag.id());

            // then
            assertThat(keyColumns).containsExactly("person_id", "id");
            assertThat(probeCount(connection)).isEqualTo(1L);
            assertThatThrownBy(() -> insertProbeRow(connection, owner.id(), UUID.randomUUID()))
                    .as("the database rejects an assignment to a tag of nobody")
                    .isInstanceOf(SQLException.class);
            bean(TagService.class).delete(owner.id(), tag.id());
            assertThat(probeCount(connection))
                    .as("the tag deletion cascades to its assignments")
                    .isZero();
        } finally {
            jdbc().sql("drop table if exists " + PROBE_TABLE).update();
        }
    }

    private static List<String> uniqueKeyColumns(Connection connection, String keyName) throws SQLException {
        List<String> columns = new ArrayList<>();
        try (var indexes = connection.getMetaData().getIndexInfo(null, connection.getSchema(), "tag", true, false)) {
            while (indexes.next()) {
                if (keyName.equals(indexes.getString("INDEX_NAME"))) {
                    columns.add(indexes.getString("COLUMN_NAME"));
                }
            }
        }
        return columns;
    }

    private static void createProbeTable(Connection connection) throws SQLException {
        try (Statement statement = connection.createStatement()) {
            statement.execute("create table " + PROBE_TABLE + " ("
                    + "person_id uuid not null, "
                    + "tag_id uuid not null, "
                    + "constraint " + PROBE_TABLE + "_pk primary key (person_id, tag_id), "
                    + "constraint " + PROBE_TABLE + "_tag_fk foreign key (person_id, tag_id) "
                    + "references tag (person_id, id) on delete cascade)");
        }
    }

    private static void insertProbeRow(Connection connection, PersonId owner, UUID tagId) throws SQLException {
        try (var insert =
                connection.prepareStatement("insert into " + PROBE_TABLE + " (person_id, tag_id) values (?, ?)")) {
            insert.setObject(1, owner.value());
            insert.setObject(2, tagId);
            insert.executeUpdate();
        }
    }

    private static long probeCount(Connection connection) throws SQLException {
        try (var statement = connection.createStatement();
                var result = statement.executeQuery("select count(*) from " + PROBE_TABLE)) {
            result.next();
            return result.getLong(1);
        }
    }
}
