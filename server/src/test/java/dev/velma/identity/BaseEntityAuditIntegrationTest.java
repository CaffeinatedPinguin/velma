package dev.velma.identity;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.internal.PersonStore;
import dev.velma.testsupport.PostgresIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

/** The shared audit columns use the injected clock and never change the creation time on update. */
class BaseEntityAuditIntegrationTest extends PostgresIntegrationTest {

    private static final String ISSUER = "https://issuer.example.com";

    private static final Instant CREATED = Instant.parse("2026-01-01T00:00:00Z");

    private static final Instant UPDATED = CREATED.plusSeconds(60);

    @AfterEach
    void clearClock() {
        clock().clearPin();
    }

    @Test
    void savingStampsBothTimesAndAnUpdateMovesOnlyTheModificationTime() {
        // given
        TestClock clock = clock();
        clock.pinAt(CREATED);
        String subject = "audit-" + UUID.randomUUID();
        Person person = bean(PersonService.class).signIn(new IdentityLink(ISSUER, subject), "Audit Person", null);
        Timestamps inserted = timestampsOf(person.id());
        // when
        clock.pinAt(UPDATED);
        bean(PersonStore.class).setTimeZone(person.id(), "Europe/Warsaw");
        Timestamps updated = timestampsOf(person.id());
        // then
        assertThat(person.createdAt()).isEqualTo(CREATED);
        assertThat(inserted.createdAt()).isEqualTo(CREATED);
        assertThat(inserted.updatedAt()).isEqualTo(CREATED);
        assertThat(updated.createdAt()).isEqualTo(CREATED);
        assertThat(updated.updatedAt()).isEqualTo(UPDATED);
    }

    private TestClock clock() {
        return bean(TestClock.class);
    }

    private Timestamps timestampsOf(PersonId person) {
        return jdbc().sql("select created_at, updated_at from person where id = ?")
                .param(person.value())
                .query((resultSet, row) ->
                        new Timestamps(instantOf(resultSet, "created_at"), instantOf(resultSet, "updated_at")))
                .single();
    }

    private static Instant instantOf(ResultSet resultSet, String column) throws SQLException {
        OffsetDateTime value = resultSet.getObject(column, OffsetDateTime.class);
        return Objects.requireNonNull(value).toInstant();
    }

    private record Timestamps(Instant createdAt, Instant updatedAt) {}
}
