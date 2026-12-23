package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.persistence.SealableEntity;
import dev.velma.testsupport.PostgresIntegrationTest;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.Table;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/**
 * Every table that stores cipher text must protect it the same way (ADR 0014). A new encryptable
 * type fails here until it has the entity base class and the constraints.
 */
@Tag("guard")
class SealableSchemaIntegrationTest extends PostgresIntegrationTest {

    /** Child tables that hold no readable copy of the encrypted text. */
    private static final Set<String> PLAIN_METADATA = Set.of("note_tag");

    @Test
    void everyTableWithCipherTextIsProtected() {
        // given
        List<String> tables = strings("select table_name from information_schema.columns"
                + " where column_name = 'cipher_text' and table_schema = current_schema()");

        // when
        boolean found = !tables.isEmpty();

        // then
        assertThat(found).isTrue();
        for (String table : tables) {
            assertThat(entityOf(table)).as(table).isAssignableTo(SealableEntity.class);
            assertThat(checksOf(table))
                    .as("%s ties the kind to the cipher text", table)
                    .anySatisfy(check -> assertThat(check).contains("encrypted", "cipher_text"));

            assertThat(foreignKeysOf(table))
                    .as("%s takes its kind from its container", table)
                    .anySatisfy(
                            key -> assertThat(key).startsWith("FOREIGN KEY (").contains("encrypted) REFERENCES"));

            assertThat(childKeysWithoutKind(table))
                    .as("%s: a child table either refuses encrypted parents or is listed as plain metadata", table)
                    .isSubsetOf(PLAIN_METADATA);
        }
    }

    private Class<?> entityOf(String table) {
        return bean(EntityManagerFactory.class).getMetamodel().getEntities().stream()
                .<Class<?>>map(entity -> entity.getJavaType())
                .filter(type -> {
                    Table mapped = type.getAnnotation(Table.class);
                    return mapped != null && mapped.name().equals(table);
                })
                .findFirst()
                .orElseThrow(() -> new AssertionError("No entity maps the table " + table));
    }

    private List<String> checksOf(String table) {
        return strings("select pg_get_constraintdef(oid) from pg_constraint"
                + " where contype = 'c' and conrelid = to_regclass('" + table + "')");
    }

    private List<String> foreignKeysOf(String table) {
        return strings("select pg_get_constraintdef(oid) from pg_constraint"
                + " where contype = 'f' and conrelid = to_regclass('" + table + "')");
    }

    private List<String> childKeysWithoutKind(String table) {
        return strings("select conrelid::regclass::text from pg_constraint"
                + " where contype = 'f' and confrelid = to_regclass('" + table + "')"
                + " and pg_get_constraintdef(oid) not like '%encrypted) REFERENCES%'");
    }

    private List<String> strings(String sql) {
        return jdbc().sql(sql).query(String.class).list().stream()
                .map(String::valueOf)
                .toList();
    }
}
