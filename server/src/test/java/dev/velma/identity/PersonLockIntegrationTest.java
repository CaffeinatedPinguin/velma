package dev.velma.identity;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.testsupport.PostgresIntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.IllegalTransactionStateException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** The per-person write mutex only works inside the caller's transaction and never ignores a gap. */
class PersonLockIntegrationTest extends PostgresIntegrationTest {

    private static final PersonId UNKNOWN = new PersonId(UUID.randomUUID());

    @Test
    void lockRequiresACallerTransaction() {
        // given
        PersonService persons = bean(PersonService.class);

        // when
        // then
        assertThatThrownBy(() -> persons.lock(UNKNOWN))
                .as("a lock outside a transaction would be released immediately")
                .isInstanceOf(IllegalTransactionStateException.class);
    }

    @Test
    void lockRejectsAMissingPersonInsideATransaction() {
        // given
        TransactionTemplate transaction = new TransactionTemplate(bean(PlatformTransactionManager.class));

        // when
        // then
        assertThatThrownBy(() -> transaction.executeWithoutResult(
                        status -> bean(PersonService.class).lock(UNKNOWN)))
                .as("a missing person row is an error, not a silent no-op")
                .isInstanceOf(IllegalStateException.class);
    }
}
