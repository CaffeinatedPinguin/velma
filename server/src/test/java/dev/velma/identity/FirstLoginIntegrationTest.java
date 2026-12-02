package dev.velma.identity;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.testsupport.PostgresIntegrationTest;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;

class FirstLoginIntegrationTest extends PostgresIntegrationTest {

    private static final String ISSUER = "https://issuer.example.com";

    private static final String OTHER_ISSUER = "https://other.example.com";

    private static final long WAIT_SECONDS = 30;

    @Test
    void twoParallelFirstLoginsOfTheSameIdentityCreateOnePerson() throws Exception {
        // given
        PersonService persons = bean(PersonService.class);
        IdentityLink link = new IdentityLink(ISSUER, "race-" + UUID.randomUUID());
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        Callable<Person> signIn = () -> {
            start.await();
            return persons.signIn(link, "Racer", null);
        };

        try {
            // when
            Future<Person> first = executor.submit(signIn);
            Future<Person> second = executor.submit(signIn);
            start.countDown();
            Person firstPerson = first.get(WAIT_SECONDS, TimeUnit.SECONDS);
            Person secondPerson = second.get(WAIT_SECONDS, TimeUnit.SECONDS);

            // then
            assertThat(firstPerson.id()).isEqualTo(secondPerson.id());
            assertThat(linkRows(link)).isEqualTo(1L);
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void theSameSubjectWithAnotherIssuerCreatesAnotherPerson() {
        // given
        PersonService persons = bean(PersonService.class);
        String subject = "shared-" + UUID.randomUUID();

        // when
        Person first = persons.signIn(new IdentityLink(ISSUER, subject), "First", null);
        Person second = persons.signIn(new IdentityLink(OTHER_ISSUER, subject), "Second", null);

        // then
        assertThat(first.id()).isNotEqualTo(second.id());
    }

    @Test
    void theDisplayNameIsStoredOnlyOnTheFirstLogin() {
        // given
        PersonService persons = bean(PersonService.class);
        IdentityLink link = new IdentityLink(ISSUER, "named-" + UUID.randomUUID());

        // when
        Person first = persons.signIn(link, "Original Name", null);
        Person second = persons.signIn(link, "Changed Name", null);

        // then
        assertThat(second.displayName()).isEqualTo(first.displayName()).isEqualTo("Original Name", null);
    }

    private long linkRows(IdentityLink link) {
        return jdbc().sql("SELECT count(*) FROM person_identity WHERE issuer = ? AND subject = ?")
                .param(link.issuer())
                .param(link.subject())
                .query(Long.class)
                .single();
    }
}
