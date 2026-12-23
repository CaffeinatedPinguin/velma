package dev.velma.payments.internal;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentMethodDraft;
import dev.velma.payments.PaymentMethodService;
import dev.velma.payments.PaymentMethodType;
import dev.velma.payments.PaymentServiceCatalog;
import dev.velma.payments.PaymentServiceDraft;
import dev.velma.payments.PaymentServiceView;
import dev.velma.payments.ProviderDetails;
import dev.velma.payments.ScheduleChange;
import dev.velma.payments.ServiceReminders;
import dev.velma.payments.ServiceType;
import dev.velma.payments.SettleMode;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.payments.domain.ScheduleUnit;
import dev.velma.payments.domain.ScheduleVariant;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import dev.velma.web.ApiException;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * The races of the services on PostgreSQL: the service row lock and the unique key of an occurrence
 * serialize materialization, rhythm change, end and renewal (ADR 0003).
 */
class PaymentsConcurrencyTest extends SecurityIntegrationTest {

    private static final int PARALLEL = 6;

    private static final int ROUNDS = 5;

    private static final int WAIT_SECONDS = 30;

    private static final long LOCK_WAIT_MILLIS = 400;

    private static final LocalDate MARCH_TENTH = LocalDate.of(2026, 3, 10);

    @BeforeEach
    void pinTheClock() {
        bean(TestClock.class).pinAt(Instant.parse("2026-03-10T12:00:00Z"));
    }

    @AfterEach
    void releaseTheClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void parallelMaterializationsCreateEveryPeriodExactlyOnce() throws Exception {
        // given
        Person owner = owner();
        UUID id = createService(owner, LocalDate.of(2026, 1, 10), null);

        // when
        List<Integer> created =
                inParallel(PARALLEL, () -> bean(Materializer.class).materialize(owner.id(), id, MARCH_TENTH));

        // then
        int total = created.stream().mapToInt(Integer::intValue).sum();
        assertThat(total).isEqualTo(3);
        assertThat(periodsOf(id)).containsExactly("2026-01-10", "2026-02-10", "2026-03-10");
    }

    @Test
    void aMaterializationThatWaitsForTheLockStopsAtTheEndDateSetByTheHolder() throws Exception {
        // given
        Person owner = owner();
        UUID id = createService(owner, LocalDate.of(2026, 1, 10), null);
        PlatformTransactionManager transactions = bean(PlatformTransactionManager.class);
        CountDownLatch locked = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<?> holder =
                    executor.submit(() -> new TransactionTemplate(transactions).executeWithoutResult(status -> {
                        UUID personId = owner.id().value();
                        var entity = bean(PaymentServiceRepository.class)
                                .findLockedByIdAndPersonId(id, personId)
                                .orElseThrow();

                        entity.endAt(LocalDate.of(2026, 2, 10));
                        locked.countDown();
                        await(release);
                    }));

            assertThat(locked.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();

            // when
            Future<Integer> stale =
                    executor.submit(() -> bean(Materializer.class).materialize(owner.id(), id, MARCH_TENTH));

            Thread.sleep(LOCK_WAIT_MILLIS);
            boolean waiting = !stale.isDone();
            release.countDown();
            holder.get(WAIT_SECONDS, TimeUnit.SECONDS);
            int created = stale.get(WAIT_SECONDS, TimeUnit.SECONDS);

            // then
            assertThat(waiting).as("the materialization waits for the row lock").isTrue();
            assertThat(created).isEqualTo(2);
            assertThat(periodsOf(id)).containsExactly("2026-01-10", "2026-02-10");
        } finally {
            release.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void materializationNeverOutrunsAConcurrentRhythmChange() throws Exception {
        // given
        List<UUID> ids = new ArrayList<>();
        Person owner = owner();
        for (int round = 0; round < ROUNDS; round++) {
            LocalDate anchor = LocalDate.of(2026, 1, 31);
            UUID serviceId = createService(owner, anchor, null);
            ids.add(serviceId);
        }

        ExecutorService executor = Executors.newFixedThreadPool(2 * ROUNDS);
        try {
            CountDownLatch start = new CountDownLatch(1);
            List<Future<?>> work = new ArrayList<>();
            for (UUID id : ids) {
                work.add(executor.submit(() -> {
                    start.await();
                    return bean(Materializer.class).materialize(owner.id(), id, MARCH_TENTH);
                }));
                work.add(executor.submit(() -> {
                    start.await();
                    var change = new ScheduleChange(
                            LocalDate.of(2026, 4, 30), ScheduleUnit.WEEKS, 2, ScheduleVariant.FIXED_DAY);

                    return bean(PaymentServiceStore.class).changeSchedule(owner.id(), id, change, MARCH_TENTH);
                }));
            }

            // when
            start.countDown();
            for (Future<?> future : work) {
                future.get(WAIT_SECONDS, TimeUnit.SECONDS);
            }

            // then
            for (UUID id : ids) {
                assertThat(periodsOf(id)).containsExactly("2026-01-31", "2026-02-28", "2026-03-31");
                assertThat(anchorOf(id)).isEqualTo("2026-04-30");
            }
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void twoParallelRenewalsOfOneServiceLeaveExactlyOneRenewal() throws Exception {
        // given
        Person owner = owner();
        UUID id = createService(owner, LocalDate.of(2026, 1, 10), null);
        LocalDate may = LocalDate.of(2026, 5, 10);
        LocalDate june = LocalDate.of(2026, 6, 10);
        List<ScheduleRule> rules = List.of(
                ScheduleRule.fromAnchor(may, ScheduleUnit.MONTHS, 1, ScheduleVariant.FIXED_DAY),
                ScheduleRule.fromAnchor(june, ScheduleUnit.MONTHS, 1, ScheduleVariant.FIXED_DAY));

        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(rules.size());
        try {
            List<Future<String>> renewals = new ArrayList<>();
            for (ScheduleRule rule : rules) {
                renewals.add(executor.submit(() -> {
                    start.await();
                    try {
                        bean(PaymentServiceCatalog.class).renew(owner.id(), id, draft(null), rule);
                        return "renewed";
                    } catch (ApiException exception) {
                        return exception.getErrorCode().getCode();
                    }
                }));
            }

            // when
            start.countDown();
            List<String> outcomes = new ArrayList<>();
            for (Future<String> renewal : renewals) {
                outcomes.add(renewal.get(WAIT_SECONDS, TimeUnit.SECONDS));
            }

            // then
            assertThat(outcomes)
                    .containsExactlyInAnyOrder("renewed", PaymentError.PAYMENT_SERVICE_ALREADY_RENEWED.getCode());

            Long storedRenewals = jdbc().sql("select count(*) from payment_service where renewed_from_id = ?")
                    .param(id)
                    .query(Long.class)
                    .single();

            assertThat(storedRenewals).isEqualTo(1);
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void deletingAMethodWhileAServiceChoosesItNeverBreaksTheReference() throws Exception {
        // given
        Person owner = owner();
        PersonId person = owner.id();
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            for (int round = 0; round < ROUNDS; round++) {
                UUID method = bean(PaymentMethodService.class)
                        .create(
                                person,
                                new PaymentMethodDraft(
                                        PaymentMethodType.CASH, "Cash", false, null, null, null, null, null))
                        .id();

                CountDownLatch start = new CountDownLatch(1);
                Future<String> creation = executor.submit(() -> {
                    start.await();
                    try {
                        LocalDate anchor = LocalDate.of(2026, 1, 10);
                        PaymentServiceView view =
                                bean(PaymentServiceCatalog.class).create(person, draft(method), anchoredAt(anchor));

                        return view.service().id().toString();
                    } catch (ApiException exception) {
                        return exception.getErrorCode().getCode();
                    }
                });

                Future<Boolean> removal = executor.submit(() -> {
                    start.await();
                    bean(PaymentMethodService.class).delete(person, method);

                    return true;
                });

                // when
                start.countDown();
                String created = creation.get(WAIT_SECONDS, TimeUnit.SECONDS);
                removal.get(WAIT_SECONDS, TimeUnit.SECONDS);

                // then
                boolean createdService = !created.equals(PaymentError.PAYMENT_METHOD_NOT_FOUND.getCode());
                Long stored = jdbc().sql("select count(*) from payment_method where id = ?")
                        .param(method)
                        .query(Long.class)
                        .single();

                assertThat(stored)
                        .as("a method that a service chose is retired, never removed; otherwise it is gone")
                        .isEqualTo(createdService ? 1L : 0L);

                if (createdService) {
                    Boolean retired = jdbc().sql("select retired from payment_method where id = ?")
                            .param(method)
                            .query(Boolean.class)
                            .single();

                    assertThat(retired).isTrue();
                }
            }
        } finally {
            executor.shutdownNow();
        }
    }

    private Person owner() {
        return person("payments-race-" + UUID.randomUUID());
    }

    private UUID createService(Person owner, LocalDate anchor, @Nullable UUID method) {
        PaymentServiceView view =
                bean(PaymentServiceCatalog.class).create(owner.id(), draft(method), anchoredAt(anchor));

        return view.service().id();
    }

    private static ScheduleRule anchoredAt(LocalDate anchor) {
        return ScheduleRule.fromAnchor(anchor, ScheduleUnit.MONTHS, 1, ScheduleVariant.FIXED_DAY);
    }

    private static PaymentServiceDraft draft(@Nullable UUID method) {
        return new PaymentServiceDraft(
                ServiceType.BILL,
                "Race " + UUID.randomUUID(),
                null,
                List.of(),
                method,
                null,
                null,
                SettleMode.MANUAL,
                true,
                null,
                ProviderDetails.EMPTY,
                ServiceReminders.INHERIT);
    }

    private <T> List<T> inParallel(int threads, Callable<T> task) throws Exception {
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        try {
            List<Future<T>> futures = new ArrayList<>();
            for (int index = 0; index < threads; index++) {
                futures.add(executor.submit(() -> {
                    ready.countDown();
                    start.await();

                    return task.call();
                }));
            }

            assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            List<T> results = new ArrayList<>();
            for (Future<T> future : futures) {
                results.add(future.get(WAIT_SECONDS, TimeUnit.SECONDS));
            }

            return results;
        } finally {
            executor.shutdownNow();
        }
    }

    private List<String> periodsOf(UUID serviceId) {
        return jdbc()
                .sql("select expected_date from payment_occurrence where service_id = ? order by expected_date")
                .param(serviceId)
                .query(LocalDate.class)
                .list()
                .stream()
                .map(String::valueOf)
                .toList();
    }

    private String anchorOf(UUID serviceId) {
        return jdbc().sql("select anchor_date from payment_service where id = ?")
                .param(serviceId)
                .query(LocalDate.class)
                .single()
                .toString();
    }

    private static void await(CountDownLatch latch) {
        try {
            latch.await(WAIT_SECONDS, TimeUnit.SECONDS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
        }
    }
}
