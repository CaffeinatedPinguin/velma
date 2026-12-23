package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.testsupport.PostgresIntegrationTest;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.lang.reflect.ParameterizedType;
import java.lang.reflect.Type;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import org.junit.jupiter.api.Test;

class EntityColumnLengthIntegrationTest extends PostgresIntegrationTest {

    private static final int DEFAULT_COLUMN_LENGTH = 255;

    @Test
    void everyStringColumnLengthInTheEntityModelMatchesTheSchema() {
        // given
        Set<String> tables = new HashSet<>();
        Map<String, Integer> declared = new TreeMap<>();
        for (Class<?> entity : entities()) {
            String table = tableNameOf(entity);
            tables.add(table);
            collectColumns(entity, table, tables, declared);
        }

        // when
        Map<String, Integer> actual = stringColumnsOf(tables);
        // then
        assertThat(declared).containsExactlyInAnyOrderEntriesOf(actual);
    }

    private List<Class<?>> entities() {
        return bean(EntityManagerFactory.class).getMetamodel().getEntities().stream()
                .<Class<?>>map(entity -> entity.getJavaType())
                .toList();
    }

    private static void collectColumns(
            Class<?> entity, String table, Set<String> tables, Map<String, Integer> columns) {
        for (Class<?> current = entity; current != null && current != Object.class; current = current.getSuperclass()) {
            for (Field field : current.getDeclaredFields()) {
                collectField(field, table, tables, columns);
            }
        }
    }

    private static void collectField(Field field, String table, Set<String> tables, Map<String, Integer> columns) {
        if (Modifier.isStatic(field.getModifiers())
                || field.isSynthetic()
                || field.isAnnotationPresent(Transient.class)
                || field.isAnnotationPresent(Embedded.class)) {
            return;
        }

        CollectionTable collectionTable = field.getAnnotation(CollectionTable.class);
        if (collectionTable != null) {
            collectCollection(field, collectionTable.name(), tables, columns);
            return;
        }

        if (isCharacterField(field)) {
            Column column = field.getAnnotation(Column.class);
            if (column != null && "text".equalsIgnoreCase(column.columnDefinition())) {
                return;
            }

            String name = columnName(field, column);
            int length = columnLength(column);
            columns.put(columnKey(table, name), length);
        }
    }

    private static void collectCollection(Field field, String table, Set<String> tables, Map<String, Integer> columns) {
        if (!(field.getGenericType() instanceof ParameterizedType generic)) {
            return;
        }

        Type[] arguments = generic.getActualTypeArguments();
        if (Map.class.isAssignableFrom(field.getType()) && arguments.length == 2) {
            if (arguments[0] == String.class) {
                MapKeyColumn key = field.getAnnotation(MapKeyColumn.class);
                String name = key == null || key.name().isEmpty() ? field.getName() : key.name();
                int length = key == null ? DEFAULT_COLUMN_LENGTH : key.length();
                columns.put(columnKey(table, name), length);
            }

            if (arguments[1] == String.class) {
                addValueColumn(field, table, columns);
            }
        } else if (Collection.class.isAssignableFrom(field.getType())
                && arguments.length == 1
                && arguments[0] == String.class) {
            addValueColumn(field, table, columns);
        }

        tables.add(table);
    }

    private static void addValueColumn(Field field, String table, Map<String, Integer> columns) {
        Column column = field.getAnnotation(Column.class);
        String name = columnName(field, column);
        int length = columnLength(column);
        columns.put(columnKey(table, name), length);
    }

    private static boolean isCharacterField(Field field) {
        if (field.getType() == String.class) {
            return true;
        }

        Enumerated enumerated = field.getAnnotation(Enumerated.class);
        return field.getType().isEnum() && enumerated != null && enumerated.value() == EnumType.STRING;
    }

    private static String columnName(Field field, Column column) {
        if (column == null || column.name().isEmpty()) {
            return snakeCase(field.getName());
        }

        return column.name();
    }

    private static int columnLength(Column column) {
        return column == null ? DEFAULT_COLUMN_LENGTH : column.length();
    }

    private static String tableNameOf(Class<?> entity) {
        Table table = entity.getAnnotation(Table.class);
        return table == null ? snakeCase(entity.getSimpleName()) : table.name();
    }

    private Map<String, Integer> stringColumnsOf(Set<String> tables) {
        List<ColumnMetadata> columns = jdbc().sql("""
                        select table_name, column_name, character_maximum_length
                        from information_schema.columns
                        where table_schema = current_schema()
                          and data_type in ('character varying', 'character')
                        """)
                .query((resultSet, row) -> new ColumnMetadata(
                        resultSet.getString("table_name"),
                        resultSet.getString("column_name"),
                        resultSet.getInt("character_maximum_length")))
                .list();

        Map<String, Integer> result = new TreeMap<>();
        for (ColumnMetadata column : columns) {
            if (tables.contains(column.table())) {
                String key = columnKey(column.table(), column.name());
                result.put(key, column.length());
            }
        }

        return result;
    }

    private static String columnKey(String table, String column) {
        return table + "." + column;
    }

    private static String snakeCase(String value) {
        StringBuilder result = new StringBuilder(value.length());
        for (int index = 0; index < value.length(); index++) {
            char character = value.charAt(index);
            if (Character.isUpperCase(character) && index > 0) {
                result.append('_');
            }

            if (Character.isUpperCase(character)) {
                result.append(Character.toLowerCase(character));
            } else {
                result.append(character);
            }
        }

        return result.toString();
    }

    private record ColumnMetadata(String table, String name, int length) {}
}
