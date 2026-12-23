package dev.velma.payments.internal;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.payments.AutoSettleResult;
import dev.velma.payments.OccurrenceCorrection;
import dev.velma.payments.OccurrenceDraft;
import dev.velma.payments.OccurrenceService;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentMethodDraft;
import dev.velma.payments.PaymentMethodService;
import dev.velma.payments.PaymentMethodType;
import dev.velma.payments.PaymentOccurrenceView;
import dev.velma.payments.PaymentServiceCatalog;
import dev.velma.payments.PaymentServiceDraft;
import dev.velma.payments.ProviderDetails;
import dev.velma.payments.ServiceReminders;
import dev.velma.payments.ServiceType;
import dev.velma.payments.SettleCommand;
import dev.velma.payments.SettleMode;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.payments.domain.ScheduleUnit;
import dev.velma.payments.domain.ScheduleVariant;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import dev.velma.web.ApiException;
import dev.velma.web.PageQuery;
import java.math.BigDecimal;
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
 * The races of the occurrences on PostgreSQL: the row lock makes the first write win, so the automatic
 * settling never overwrites a decision of the person and a manual settlement of a settled row changes nothing.
 */
class PaymentOccurrenceConcurrencyTest extends SecurityIntegrationTest {

    private static final int ROUNDS = 8;

    private static final int WAIT_SECONDS = 30;

    private static final long LOCK_WAIT_MILLIS = 400;

    private static final int RUNS = 4;

    private static final int DUE_ROWS = 8;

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
    void anAutomaticSettlementRacingAManualOneNeverOverwritesTheFirstWriter() throws Exception {
        // given
        Person owner = owner();
        int manualWins = 0;
        for (int round = 0; round < ROUNDS; round++) {
            UUID occurrence = dueOccurrence(owner, SettleMode.AUTO);
            CountDownLatch start = new CountDownLatch(1);
            ExecutorService executor = Executors.newFixedThreadPool(2);
            try {
                Future<String> manual = executor.submit(() -> {
                    start.await();
                    try {
                        bean(OccurrenceService.class).settle(owner.id(), occurrence, paid("77.00"));
                        return "settled";
                    } catch (ApiException exception) {
                        return exception.getErrorCode().getCode();
                    }
                });

                Future<AutoSettleResult> auto = executor.submit(() -> {
                    start.await();
                    return bean(OccurrenceService.class).autoSettle(owner.id());
                });

                // when
                start.countDown();
                String manualOutcome = manual.get(WAIT_SECONDS, TimeUnit.SECONDS);
                int autoSettled = auto.get(WAIT_SECONDS, TimeUnit.SECONDS).settled();

                // then
                String status = statusOf(occurrence);
                if (manualOutcome.equals("settled")) {
                    manualWins++;
                    assertThat(status).isEqualTo("PAID_MANUAL");
                    assertThat(autoSettled)
                            .as("the automatic run skipped the row the person settled")
                            .isZero();

                    assertThat(amountOf(occurrence)).isEqualByComparingTo("77");
                } else {
                    assertThat(manualOutcome).isEqualTo(PaymentError.OCCURRENCE_ALREADY_SETTLED.getCode());
                    assertThat(status).isEqualTo("AUTO_SETTLED");
                    assertThat(autoSettled).isEqualTo(1);
                    assertThat(amountOf(occurrence))
                            .as("the amount stays as it was")
                            .isNull();
                }
            } finally {
                executor.shutdownNow();
            }
        }

        assertThat(manualWins).isBetween(0, ROUNDS);
    }

    @Test
    void aDueDateCorrectionCommittedFirstKeepsTheRowOutOfTheAutomaticSettling() throws Exception {
        // given
        Person owner = owner();
        UUID occurrence = dueOccurrence(owner, SettleMode.AUTO);
        PlatformTransactionManager transactions = bean(PlatformTransactionManager.class);
        CountDownLatch locked = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<?> correction =
                    executor.submit(() -> new TransactionTemplate(transactions).executeWithoutResult(status -> {
                        UUID personId = owner.id().value();
                        var entity = bean(PaymentOccurrenceRepository.class)
                                .findLockedByIdAndPersonId(occurrence, personId)
                                .orElseThrow();

                        entity.correct(null, null, MARCH_TENTH.plusDays(1), null);
                        locked.countDown();
                        await(release);
                    }));

            assertThat(locked.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();

            // when
            Future<AutoSettleResult> auto =
                    executor.submit(() -> bean(OccurrenceService.class).autoSettle(owner.id()));

            Thread.sleep(LOCK_WAIT_MILLIS);
            boolean waiting = !auto.isDone();
            release.countDown();
            correction.get(WAIT_SECONDS, TimeUnit.SECONDS);
            AutoSettleResult result = auto.get(WAIT_SECONDS, TimeUnit.SECONDS);

            // then
            assertThat(waiting).as("the automatic run waits for the row lock").isTrue();
            assertThat(result.settled()).isZero();
            assertThat(statusOf(occurrence)).isEqualTo("EXPECTED");
        } finally {
            release.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void aServiceThatTurnedManualFirstIsNotSettledAutomatically() throws Exception {
        // given
        Person owner = owner();
        UUID service = serviceOf(owner, SettleMode.AUTO, null);
        bean(PaymentServiceCatalog.class).materialize(owner.id(), service);
        bean(PaymentServiceCatalog.class).update(owner.id(), service, draft(SettleMode.MANUAL, null));

        // when
        AutoSettleResult result = bean(OccurrenceService.class).autoSettle(owner.id());

        // then
        assertThat(result.settled()).isZero();
        long open = jdbc().sql("select count(*) from payment_occurrence where service_id = ? and status = 'EXPECTED'")
                .param(service)
                .query(Long.class)
                .single();

        assertThat(open).isEqualTo(1);
    }

    @Test
    void parallelAutomaticRunsSettleEveryDueRowExactlyOnce() throws Exception {
        // given
        Person owner = owner();
        LocalDate firstDue = MARCH_TENTH.minusDays(DUE_ROWS - 1);
        UUID service = serviceWith(owner, SettleMode.AUTO, null, dailyFrom(firstDue));
        bean(PaymentServiceCatalog.class).materialize(owner.id(), service);

        // when
        List<AutoSettleResult> results =
                inParallel(RUNS, () -> bean(OccurrenceService.class).autoSettle(owner.id()));

        // then
        int settledTotal = results.stream().mapToInt(AutoSettleResult::settled).sum();
        assertThat(settledTotal).isEqualTo(DUE_ROWS);
        long autoSettled = jdbc().sql(
                        "select count(*) from payment_occurrence where service_id = ? and status = 'AUTO_SETTLED'")
                .param(service)
                .query(Long.class)
                .single();

        assertThat(autoSettled).isEqualTo(DUE_ROWS);
    }

    @Test
    void aSingleUseCardSettlesExactlyOneOfTwoPaymentsRacingForIt() throws Exception {
        // given
        Person owner = owner();
        PersonId person = owner.id();
        for (int round = 0; round < ROUNDS; round++) {
            UUID card = bean(PaymentMethodService.class)
                    .create(
                            person,
                            new PaymentMethodDraft(
                                    PaymentMethodType.CARD, "Virtual", true, "9021", null, null, null, null))
                    .id();

            UUID first = oneOff(person);
            UUID second = oneOff(person);
            CountDownLatch start = new CountDownLatch(1);
            ExecutorService executor = Executors.newFixedThreadPool(2);
            try {
                List<Future<String>> attempts = new ArrayList<>();
                for (UUID target : List.of(first, second)) {
                    attempts.add(executor.submit(() -> {
                        start.await();
                        try {
                            bean(OccurrenceService.class)
                                    .settle(
                                            person,
                                            target,
                                            new SettleCommand(
                                                    PaymentStatus.PAID_MANUAL,
                                                    new BigDecimal("5"),
                                                    "PLN",
                                                    null,
                                                    card,
                                                    null));

                            return "settled";
                        } catch (ApiException exception) {
                            return exception.getErrorCode().getCode();
                        }
                    }));
                }

                // when
                start.countDown();
                List<String> outcomes = new ArrayList<>();
                for (Future<String> attempt : attempts) {
                    outcomes.add(attempt.get(WAIT_SECONDS, TimeUnit.SECONDS));
                }

                // then
                assertThat(outcomes)
                        .containsExactlyInAnyOrder("settled", PaymentError.PAYMENT_METHOD_SINGLE_USE_SPENT.getCode());

                long uses = jdbc().sql("select count(*) from payment_occurrence where settled_method_id = ?")
                        .param(card)
                        .query(Long.class)
                        .single();

                Boolean retired = jdbc().sql("select retired from payment_method where id = ?")
                        .param(card)
                        .query(Boolean.class)
                        .single();

                assertThat(uses).isEqualTo(1);
                assertThat(retired).isTrue();
            } finally {
                executor.shutdownNow();
            }
        }
    }

    @Test
    void aCorrectionAndASettlementOfOneRowSerializeAndKeepTheSettledState() throws Exception {
        // given
        Person owner = owner();
        for (int round = 0; round < ROUNDS; round++) {
            UUID occurrence = dueOccurrence(owner, SettleMode.MANUAL);
            CountDownLatch start = new CountDownLatch(1);
            ExecutorService executor = Executors.newFixedThreadPool(2);
            try {
                Future<?> settle = executor.submit(() -> {
                    start.await();
                    return bean(OccurrenceService.class).settle(owner.id(), occurrence, paid("10.00"));
                });

                Future<?> correct = executor.submit(() -> {
                    start.await();
                    return bean(OccurrenceService.class)
                            .correct(
                                    owner.id(),
                                    occurrence,
                                    new OccurrenceCorrection(
                                            new BigDecimal("20.00"), "PLN", MARCH_TENTH.plusDays(5), null));
                });

                // when
                start.countDown();
                settle.get(WAIT_SECONDS, TimeUnit.SECONDS);
                correct.get(WAIT_SECONDS, TimeUnit.SECONDS);

                // then
                assertThat(statusOf(occurrence)).isEqualTo("PAID_MANUAL");
                assertThat(amountOf(occurrence)).isIn(new BigDecimal("10.00"), new BigDecimal("20.00"));
            } finally {
                executor.shutdownNow();
            }
        }
    }

    private Person owner() {
        return person("payments-occurrence-race-" + UUID.randomUUID());
    }

    /** A service with one occurrence that is due today, and the id of that occurrence. */
    private UUID dueOccurrence(Person owner, SettleMode mode) {
        UUID service = serviceOf(owner, mode, null);
        PaymentServiceCatalog catalog = bean(PaymentServiceCatalog.class);
        catalog.materialize(owner.id(), service);
        List<PaymentOccurrenceView> history = catalog.history(owner.id(), service, new PageQuery(null, null, null))
                .items();

        return history.getFirst().occurrence().id();
    }

    private UUID oneOff(PersonId person) {
        var draft = new OccurrenceDraft("One-off " + UUID.randomUUID(), null, null, MARCH_TENTH, null, null);
        return bean(OccurrenceService.class)
                .createOneOff(person, draft, List.of())
                .occurrence()
                .id();
    }

    private UUID serviceOf(Person owner, SettleMode mode, @Nullable UUID method) {
        ScheduleRule rule = ScheduleRule.fromAnchor(MARCH_TENTH, ScheduleUnit.MONTHS, 1, ScheduleVariant.FIXED_DAY);
        return serviceWith(owner, mode, method, rule);
    }

    private UUID serviceWith(Person owner, SettleMode mode, @Nullable UUID method, ScheduleRule rule) {
        return bean(PaymentServiceCatalog.class)
                .create(owner.id(), draft(mode, method), rule)
                .service()
                .id();
    }

    private static ScheduleRule dailyFrom(LocalDate anchor) {
        return ScheduleRule.fromAnchor(anchor, ScheduleUnit.DAYS, 1, ScheduleVariant.FIXED_DAY);
    }

    private static PaymentServiceDraft draft(SettleMode mode, @Nullable UUID method) {
        return new PaymentServiceDraft(
                ServiceType.BILL,
                "Race " + UUID.randomUUID(),
                null,
                List.of(),
                method,
                null,
                null,
                mode,
                true,
                null,
                ProviderDetails.EMPTY,
                ServiceReminders.INHERIT);
    }

    private static SettleCommand paid(String amount) {
        return new SettleCommand(PaymentStatus.PAID_MANUAL, new BigDecimal(amount), "PLN", null, null, null);
    }

    private String statusOf(UUID occurrence) {
        return jdbc().sql("select status from payment_occurrence where id = ?")
                .param(occurrence)
                .query(String.class)
                .single();
    }

    private @Nullable BigDecimal amountOf(UUID occurrence) {
        return jdbc().sql("select amount from payment_occurrence where id = ?")
                .param(occurrence)
                .query(BigDecimal.class)
                .optional()
                .orElse(null);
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

    private static void await(CountDownLatch latch) {
        try {
            latch.await(WAIT_SECONDS, TimeUnit.SECONDS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
        }
    }
}
