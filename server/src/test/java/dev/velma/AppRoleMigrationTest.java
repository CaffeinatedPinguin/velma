package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.Container.ExecResult;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.MountableFile;

/** The init and upgrade scripts provision pg_trgm without database-wide CREATE for the app role. */
class AppRoleMigrationTest {

    private static final String IMAGE = "postgres:17-alpine";

    private static final String APP_USER = "velma_app_migration";

    private static final String APP_PASSWORD = "test-app-password";

    private static final String INIT_SCRIPT = "ops/app/postgres/init-app-role.sh";

    private static final String UPGRADE_SCRIPT = "ops/app/postgres/upgrade-existing-install.sh";

    private static final String INIT_SCRIPT_TARGET = "/docker-entrypoint-initdb.d/10-app-role.sh";

    private static final String UPGRADE_SCRIPT_TARGET = "/tmp/upgrade-existing-install.sh";

    @Test
    void aFreshInstallProvisionsTrigramWithoutDatabaseCreate() throws Exception {
        // given
        Path initScript = repositoryRoot().resolve(INIT_SCRIPT);
        String initScriptPath = initScript.toString();
        MountableFile initFile = MountableFile.forHostPath(initScriptPath);
        PostgreSQLContainer postgres = new PostgreSQLContainer(IMAGE)
                .withEnv("VELMA_DB_USER", APP_USER)
                .withEnv("VELMA_DB_PASSWORD", APP_PASSWORD)
                .withCopyFileToContainer(initFile, INIT_SCRIPT_TARGET);

        postgres.start();
        try {
            // when
            boolean databaseCreate = hasDatabasePrivilege(postgres, "CREATE");
            boolean databaseConnect = hasDatabasePrivilege(postgres, "CONNECT");
            boolean schemaCreate = hasSchemaPrivilege(postgres, "CREATE");
            long extensions = extensionCount(postgres);

            // then
            assertThat(databaseCreate).isFalse();
            assertThat(databaseConnect).isTrue();
            assertThat(schemaCreate).isTrue();
            assertThat(extensions).isEqualTo(1L);
            assertThatCode(() -> runSearchMigrationStatementsAsApp(postgres)).doesNotThrowAnyException();
        } finally {
            postgres.stop();
        }
    }

    @Test
    void anUpgradeFromPreviousGrantsProvisionsTrigramAndRevokesDatabaseCreate() throws Exception {
        // given
        Path upgradeScript = repositoryRoot().resolve(UPGRADE_SCRIPT);
        String upgradeScriptPath = upgradeScript.toString();
        MountableFile upgradeFile = MountableFile.forHostPath(upgradeScriptPath);
        PostgreSQLContainer postgres = new PostgreSQLContainer(IMAGE)
                .withEnv("VELMA_DB_USER", APP_USER)
                .withCopyFileToContainer(upgradeFile, UPGRADE_SCRIPT_TARGET);

        postgres.start();
        try {
            createPreviousGrants(postgres);

            // when
            ExecResult result = postgres.execInContainer("sh", UPGRADE_SCRIPT_TARGET);

            // then
            assertThat(result.getExitCode()).as(result.getStderr()).isZero();
            assertThat(extensionCount(postgres)).isEqualTo(1L);
            assertThat(hasDatabasePrivilege(postgres, "CREATE")).isFalse();
            assertThat(hasDatabasePrivilege(postgres, "CONNECT")).isTrue();
            assertThat(hasSchemaPrivilege(postgres, "CREATE")).isTrue();
            assertThatCode(() -> runSearchMigrationStatementsAsApp(postgres)).doesNotThrowAnyException();
        } finally {
            postgres.stop();
        }
    }

    private static void createPreviousGrants(PostgreSQLContainer postgres) throws SQLException {
        String database = postgres.getDatabaseName();
        try (Connection connection = adminConnection(postgres);
                Statement statement = connection.createStatement()) {
            statement.execute("CREATE ROLE " + APP_USER + " LOGIN PASSWORD '" + APP_PASSWORD
                    + "' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS");

            statement.execute("GRANT CONNECT, CREATE ON DATABASE " + database + " TO " + APP_USER);
            statement.execute("REVOKE CONNECT ON DATABASE " + database + " FROM PUBLIC");
            statement.execute("GRANT USAGE, CREATE ON SCHEMA public TO " + APP_USER);
        }
    }

    private static void runSearchMigrationStatementsAsApp(PostgreSQLContainer postgres) throws SQLException {
        try (Connection connection = appConnection(postgres);
                Statement statement = connection.createStatement()) {
            statement.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm");
            statement.execute("CREATE TABLE migration_probe (title text)");
            statement.execute("CREATE INDEX migration_probe_trgm_idx"
                    + " ON migration_probe USING GIN (lower(title) gin_trgm_ops)");

            statement.execute("DROP TABLE migration_probe");
        }
    }

    private static long extensionCount(PostgreSQLContainer postgres) throws SQLException {
        String sql = "SELECT count(*) FROM pg_extension WHERE extname = 'pg_trgm'";
        try (Connection connection = adminConnection(postgres);
                PreparedStatement statement = connection.prepareStatement(sql);
                ResultSet result = statement.executeQuery()) {
            result.next();
            return result.getLong(1);
        }
    }

    private static boolean hasDatabasePrivilege(PostgreSQLContainer postgres, String privilege) throws SQLException {
        return booleanPrivilege(postgres, "SELECT has_database_privilege(?, current_database(), ?)", privilege);
    }

    private static boolean hasSchemaPrivilege(PostgreSQLContainer postgres, String privilege) throws SQLException {
        return booleanPrivilege(postgres, "SELECT has_schema_privilege(?, 'public', ?)", privilege);
    }

    private static boolean booleanPrivilege(PostgreSQLContainer postgres, String sql, String privilege)
            throws SQLException {
        try (Connection connection = adminConnection(postgres);
                PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, APP_USER);
            statement.setString(2, privilege);
            try (ResultSet result = statement.executeQuery()) {
                result.next();
                return result.getBoolean(1);
            }
        }
    }

    private static Connection adminConnection(PostgreSQLContainer postgres) throws SQLException {
        return DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword());
    }

    private static Connection appConnection(PostgreSQLContainer postgres) throws SQLException {
        String url = postgres.getJdbcUrl();
        return DriverManager.getConnection(url, APP_USER, APP_PASSWORD);
    }

    private static Path repositoryRoot() {
        Path current = Path.of("").toAbsolutePath();
        while (current != null) {
            if (Files.exists(current.resolve(INIT_SCRIPT))) {
                return current;
            }

            current = current.getParent();
        }

        throw new IllegalStateException("Cannot find " + INIT_SCRIPT);
    }
}
