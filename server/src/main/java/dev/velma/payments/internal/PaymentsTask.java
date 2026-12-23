package dev.velma.payments.internal;

import dev.velma.background.BackgroundTask;
import dev.velma.identity.PersonId;
import dev.velma.payments.AutoSettleResult;
import dev.velma.payments.OccurrenceService;
import dev.velma.payments.PaymentServiceCatalog;
import dev.velma.payments.PaymentTaskProperties;
import dev.velma.web.ApiException;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.TransactionException;

/**
 * The background task "payments": at start and then every period it visits every person with payment
 * data, page by page, and for each person materializes the periods that have come, settles the due
 * automatic payments until none is left (bounded by {@code velma.payments.task.max-settle-rounds}) and
 * plans the reminders. Every step is idempotent and guarded by row locks and unique keys, so several
 * instances may run it at once. A failure of one person is logged and never stops the others.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentsTask implements BackgroundTask {

    private static final String NAME = "payments";

    private final PaymentPersons persons;

    private final PaymentServiceCatalog catalog;

    private final OccurrenceService occurrenceService;

    private final PaymentReminderPlanner planner;

    private final PaymentTaskProperties properties;

    @Override
    public String name() {
        return NAME;
    }

    @Override
    public Duration period() {
        return properties.period();
    }

    @Override
    public void run() {
        int visited = 0;
        int failed = 0;
        @Nullable UUID after = null;
        List<UUID> page;
        do {
            page = persons.page(after, properties.batchSize());
            for (UUID id : page) {
                visited++;
                if (!runPerson(new PersonId(id))) {
                    failed++;
                }

                after = id;
            }
        } while (page.size() == properties.batchSize());
        log.info("The payments task visited {} people; {} failed.", visited, failed);
    }

    /** Runs the three steps for one person; returns false when the person failed. */
    boolean runPerson(PersonId person) {
        try {
            catalog.materializeAll(person);
            settleDue(person);
            planner.plan(person);

            return true;
        } catch (DataAccessException
                | TransactionException
                | ApiException
                | IllegalArgumentException
                | IllegalStateException failure) {
            log.warn("The payments task failed for person {}.", person.value(), failure);
            return false;
        }
    }

    private void settleDue(PersonId person) {
        for (int round = 0; round < properties.maxSettleRounds(); round++) {
            AutoSettleResult result = occurrenceService.autoSettle(person);
            if (!result.more()) {
                return;
            }
        }

        log.debug("The auto-settle rounds of person {} ran out with due payments left.", person.value());
    }
}
