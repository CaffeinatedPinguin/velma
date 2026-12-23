package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.testsupport.PostgresIntegrationTest;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;

/**
 * The database guard behind dense task-list positions: one unique key per person and position,
 * checked at commit so a renumbering transaction may pass through duplicates.
 */
class TaskListSchemaIntegrationTest extends PostgresIntegrationTest {

    @Test
    void aDuplicatePositionOfOnePersonIsRejectedAtCommit() throws Exception {
        // given
        UUID owner = UUID.randomUUID();
        try (Connection connection = connection()) {
            connection.setAutoCommit(false);
            insert(connection, owner, "Pierwsza", 1);
            insert(connection, owner, "Druga", 1);

            // when
            // then
            assertThatThrownBy(connection::commit)
                    .as("the database rejects duplicate positions at commit")
                    .isInstanceOf(SQLException.class);

            connection.rollback();
        }
    }

    @Test
    void aTransientDuplicateInsideOneTransactionIsAllowed() throws Exception {
        // given
        UUID owner = UUID.randomUUID();
        UUID first = UUID.randomUUID();
        UUID second = UUID.randomUUID();
        try (Connection connection = connection()) {
            connection.setAutoCommit(false);
            insert(connection, first, owner, "Pierwsza", 1);
            insert(connection, second, owner, "Druga", 1);
            updatePosition(connection, first, 2);

            // when
            connection.commit();

            // then
            assertThat(positionsOf(connection, owner)).containsExactly(1, 2);
        }
    }

    @Test
    void twoPersonsMayShareAPosition() throws Exception {
        // given
        UUID firstOwner = UUID.randomUUID();
        UUID secondOwner = UUID.randomUUID();
        try (Connection connection = connection()) {
            connection.setAutoCommit(false);
            insert(connection, firstOwner, "Pierwsza", 1);
            insert(connection, secondOwner, "Druga", 1);

            // when
            connection.commit();

            // then
            assertThat(positionsOf(connection, firstOwner)).containsExactly(1);
            assertThat(positionsOf(connection, secondOwner)).containsExactly(1);
        }
    }

    private Connection connection() throws SQLException {
        return bean(DataSource.class).getConnection();
    }

    private static void insert(Connection connection, UUID owner, String name, int position) throws SQLException {
        insert(connection, UUID.randomUUID(), owner, name, position);
    }

    private static void insert(Connection connection, UUID id, UUID owner, String name, int position)
            throws SQLException {
        try (PreparedStatement insert = connection.prepareStatement(
                "insert into task_list (id, person_id, name, archived, list_position, created_at, updated_at) "
                        + "values (?, ?, ?, false, ?, now(), now())")) {
            insert.setObject(1, id);
            insert.setObject(2, owner);
            insert.setString(3, name);
            insert.setInt(4, position);
            insert.executeUpdate();
        }
    }

    private static void updatePosition(Connection connection, UUID id, int position) throws SQLException {
        try (PreparedStatement update =
                connection.prepareStatement("update task_list set list_position = ? where id = ?")) {
            update.setInt(1, position);
            update.setObject(2, id);
            update.executeUpdate();
        }
    }

    private static List<Integer> positionsOf(Connection connection, UUID owner) throws SQLException {
        List<Integer> positions = new ArrayList<>();
        try (PreparedStatement select = connection.prepareStatement(
                "select list_position from task_list where person_id = ? order by list_position")) {
            select.setObject(1, owner);
            try (ResultSet rows = select.executeQuery()) {
                while (rows.next()) {
                    positions.add(rows.getInt(1));
                }
            }
        }

        return positions;
    }
}
