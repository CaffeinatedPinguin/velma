package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.identity.profile.ProfileService;
import dev.velma.tags.TagDraft;
import dev.velma.tags.TagService;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** The payments of a person on PostgreSQL: settling, skipping, reopening, correcting, one-off and additional ones. */
class PaymentOccurrenceApiIntegrationTest extends SecurityIntegrationTest {

    private static final String SERVICES_PATH = "/api/v1/payments/services";

    private static final String OCCURRENCES_PATH = "/api/v1/payments/occurrences";

    private static final String OCCURRENCE_PATH = OCCURRENCES_PATH + "/{id}";

    private static final String METHODS_PATH = "/api/v1/payment-methods";

    private static final String TAGS_PATH = "/api/v1/tags";

    private static final int BAD_REQUEST = 400;

    private static final int NOT_FOUND = 404;

    private static final int CONFLICT = 409;

    private static final int MANY = 5;

    private static final int DUE_ROWS = 12;

    private static final int BATCH = 10;

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final Instant MARCH_TENTH = Instant.parse("2026-03-10T12:00:00Z");

    @BeforeEach
    void pinTheClock() {
        bean(TestClock.class).pinAt(MARCH_TENTH);
    }

    @AfterEach
    void releaseTheClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void aManualPaymentNeedsAnAmountAndZeroIsValid() throws Exception {
        // given
        Person owner = owner();
        String id = occurrenceOf(owner, service(owner, "Water"), "2026-03-10");

        // when
        MvcResult missing = settle(owner, id, body("status", "PAID_MANUAL", "currency", "PLN"));
        MvcResult negative = settle(owner, id, body("status", "PAID_MANUAL", "amount", -1, "currency", "PLN"));
        MvcResult noCurrency = settle(owner, id, body("status", "PAID_MANUAL", "amount", 10));
        MvcResult autoTarget = settle(owner, id, body("status", "AUTO_SETTLED", "amount", 10, "currency", "PLN"));
        MvcResult expected = settle(owner, id, body("status", "EXPECTED"));
        MvcResult zero = settle(owner, id, body("status", "PAID_MANUAL", "amount", 0, "currency", "PLN"));

        // then
        assertThat(codeOf(missing)).isEqualTo("OCCURRENCE_AMOUNT_REQUIRED");
        assertThat(statusOf(negative)).isEqualTo(BAD_REQUEST);
        assertThat(codeOf(noCurrency)).isEqualTo("OCCURRENCE_CURRENCY_REQUIRED");
        assertThat(codeOf(autoTarget)).isEqualTo("OCCURRENCE_TARGET_NOT_ALLOWED");
        assertThat(codeOf(expected)).isEqualTo("OCCURRENCE_TARGET_NOT_ALLOWED");
        assertThat(statusOf(zero)).as(bodyOf(zero)).isEqualTo(200);
        JsonNode paid = json(zero);
        assertThat(text(paid, "status")).isEqualTo("PAID_MANUAL");
        assertThat(decimalAt(paid, "amount")).isEqualByComparingTo("0");
        assertThat(isNull(paid, "paidAt")).isFalse();
        assertThat(text(paid, "bucket")).isEqualTo("SETTLED");
    }

    @Test
    void thePaymentTakesTheCurrencyOfTheServiceAndTheMomentOfTheRequest() throws Exception {
        // given
        Person owner = owner();
        String serviceId = service(owner, "Phone", "defaultAmount", 45, "currency", "EUR");
        String id = occurrenceOf(owner, serviceId, "2026-03-10");
        String paidAt = "2026-03-09T08:30:00Z";

        // when
        JsonNode paid = settled(owner, id, "status", "PAID_MANUAL", "amount", 12.5, "paidAt", paidAt);

        // then
        assertThat(text(paid, "currency")).isEqualTo("EUR");
        assertThat(instantAt(paid, "paidAt")).isEqualTo(Instant.parse(paidAt));
        assertThat(decimalAt(paid, "amount")).isEqualByComparingTo("12.50");
    }

    @Test
    void skippingIsNotPayingZeroAndReopeningRestoresTheKnownAmount() throws Exception {
        // given
        Person owner = owner();
        String id = occurrenceOf(owner, service(owner, "Press", "defaultAmount", 30, "currency", "PLN"), "2026-03-10");

        // when
        JsonNode skipped = settled(owner, id, "status", "SKIPPED");
        JsonNode reopened = json(reopen(owner, id));

        // then
        assertThat(text(skipped, "status")).isEqualTo("SKIPPED");
        assertThat(text(skipped, "bucket")).isEqualTo("SKIPPED");
        assertThat(decimalAt(skipped, "amount")).isEqualByComparingTo("30");
        assertThat(isNull(skipped, "paidAt")).isTrue();
        assertThat(text(reopened, "status")).isEqualTo("EXPECTED");
        assertThat(decimalAt(reopened, "amount")).isEqualByComparingTo("30");
    }

    @Test
    void reopeningGivesAwaitingInvoiceWithoutADueDateAndKeepsAZeroAmount() throws Exception {
        // given
        Person owner = owner();
        String serviceId = service(owner, "Gas", "schedule", schedule("2026-03-01", "UNTIL_INVOICE"));
        String id = occurrenceOf(owner, serviceId, "2026-03-01");
        settle(owner, id, body("status", "PAID_MANUAL", "amount", 0, "currency", "PLN"));

        // when
        JsonNode reopened = json(reopen(owner, id));

        // then
        assertThat(text(reopened, "status")).isEqualTo("AWAITING_INVOICE");
        assertThat(decimalAt(reopened, "amount")).isEqualByComparingTo("0");
        assertThat(isNull(reopened, "paidAt")).isTrue();
    }

    @Test
    void settlingASettledPaymentAnswersConflictWithoutAChangeAndReopeningAnOpenOneToo() throws Exception {
        // given
        Person owner = owner();
        String id = occurrenceOf(owner, service(owner, "Rent"), "2026-03-10");
        MvcResult openReopen = reopen(owner, id);
        settle(owner, id, body("status", "PAID_MANUAL", "amount", 100, "currency", "PLN"));

        // when
        MvcResult again = settle(owner, id, body("status", "PAID_MANUAL", "amount", 999, "currency", "PLN"));
        MvcResult skip = settle(owner, id, body("status", "SKIPPED"));

        // then
        assertThat(statusOf(openReopen)).isEqualTo(CONFLICT);
        assertThat(codeOf(openReopen)).isEqualTo("OCCURRENCE_NOT_SETTLED");
        assertThat(statusOf(again)).isEqualTo(CONFLICT);
        assertThat(codeOf(again)).isEqualTo("OCCURRENCE_ALREADY_SETTLED");
        assertThat(codeOf(skip)).isEqualTo("OCCURRENCE_ALREADY_SETTLED");
        JsonNode stored = fetched(owner, id);
        assertThat(text(stored, "status")).isEqualTo("PAID_MANUAL");
        assertThat(decimalAt(stored, "amount")).isEqualByComparingTo("100");
    }

    @Test
    void aRowWaitingForAnInvoiceStaysTheSameRecordWhenADueDateAppears() throws Exception {
        // given
        Person owner = owner();
        String serviceId = service(owner, "Electricity", "schedule", schedule("2026-03-01", "UNTIL_INVOICE"));
        String id = occurrenceOf(owner, serviceId, "2026-03-01");
        JsonNode before = fetched(owner, id);
        JsonNode serviceBefore = fetchedService(owner, serviceId);

        // when
        JsonNode dated = corrected(owner, id, "amount", 186.4, "currency", "PLN", "dueDate", "2026-03-20");
        JsonNode undated = corrected(owner, id, "amount", 186.4, "currency", "PLN");

        // then
        assertThat(text(before, "status")).isEqualTo("AWAITING_INVOICE");
        assertThat(text(dated, "id")).isEqualTo(id);
        assertThat(text(dated, "status")).isEqualTo("EXPECTED");
        assertThat(text(dated, "dueDate")).isEqualTo("2026-03-20");
        assertThat(text(dated, "expectedDate")).isEqualTo("2026-03-01");
        assertThat(text(undated, "id")).isEqualTo(id);
        assertThat(text(undated, "status")).isEqualTo("AWAITING_INVOICE");
        assertThat(isNull(undated, "dueDate")).isTrue();
        JsonNode serviceAfter = fetchedService(owner, serviceId);
        assertThat(serviceAfter.path("schedule")).isEqualTo(serviceBefore.path("schedule"));
        assertThat(rowCount(serviceId)).isEqualTo(1);
    }

    @Test
    void aCorrectionNeverMovesThePeriodOrTheRhythmOfTheService() throws Exception {
        // given
        Person owner = owner();
        String serviceId = service(owner, "Internet");
        String id = occurrenceOf(owner, serviceId, "2026-02-10");
        JsonNode serviceBefore = fetchedService(owner, serviceId);

        // when
        JsonNode corrected = corrected(owner, id, "amount", 89, "currency", "PLN", "dueDate", "2026-03-30");
        JsonNode generated = json(history(owner, serviceId));

        // then
        assertThat(text(corrected, "expectedDate")).isEqualTo("2026-02-10");
        assertThat(text(corrected, "dueDate")).isEqualTo("2026-03-30");
        assertThat(flagAt(corrected, "overdue")).isFalse();
        assertThat(generated.path("items")).hasSize(3);
        JsonNode serviceAfter = fetchedService(owner, serviceId);
        assertThat(serviceAfter.path("schedule")).isEqualTo(serviceBefore.path("schedule"));
    }

    @Test
    void aSettledPaymentIsCorrectableButAPaidOneKeepsAnAmountAndTheStateStays() throws Exception {
        // given
        Person owner = owner();
        String id = occurrenceOf(owner, service(owner, "Insurance"), "2026-03-10");
        settle(owner, id, body("status", "PAID_MANUAL", "amount", 100, "currency", "PLN", "note", "first"));

        // when
        MvcResult cleared = correct(owner, id, body("currency", "PLN"));
        JsonNode corrected = corrected(owner, id, "amount", 120, "currency", "PLN", "dueDate", "2026-03-12");
        MvcResult invalid = correct(owner, id, body("amount", 1.234, "currency", "PLN"));

        // then
        assertThat(codeOf(cleared)).isEqualTo("OCCURRENCE_AMOUNT_REQUIRED");
        assertThat(text(corrected, "status")).isEqualTo("PAID_MANUAL");
        assertThat(decimalAt(corrected, "amount")).isEqualByComparingTo("120");
        assertThat(text(corrected, "dueDate")).isEqualTo("2026-03-12");
        assertThat(isNull(corrected, "note")).isTrue();
        assertThat(statusOf(invalid)).isEqualTo(BAD_REQUEST);
    }

    @Test
    void anOverduePaymentIsComputedAndAWaitingOneNeverIs() throws Exception {
        // given
        Person owner = owner();
        String serviceId = service(owner, "Phone");
        String late = occurrenceOf(owner, serviceId, "2026-02-10");
        String today = occurrenceOf(owner, serviceId, "2026-03-10");
        String gas = service(owner, "Gas", "schedule", schedule("2026-01-01", "UNTIL_INVOICE"));
        String waiting = occurrenceOf(owner, gas, "2026-01-01");

        // when
        JsonNode overdue = fetched(owner, late);
        JsonNode due = fetched(owner, today);
        JsonNode invoice = fetched(owner, waiting);

        // then
        assertThat(flagAt(overdue, "overdue")).isTrue();
        assertThat(text(overdue, "bucket")).isEqualTo("OVERDUE");
        assertThat(text(overdue, "dashboardMonth")).isEqualTo("2026-02");
        assertThat(flagAt(due, "overdue")).isFalse();
        assertThat(text(due, "bucket")).isEqualTo("DUE");
        assertThat(flagAt(invoice, "overdue")).isFalse();
        assertThat(text(invoice, "bucket")).isEqualTo("AWAITING_INVOICE");
        assertThat(text(invoice, "dashboardMonth")).isEqualTo("2026-01");
    }

    @Test
    void aOneOffPaymentCarriesItsOwnTagsAndOnlyItCanBeDeleted() throws Exception {
        // given
        Person owner = owner();
        UUID home = tag(owner, "Home");
        UUID method = method(owner, "Cash");
        Map<String, Object> request = body(
                "title",
                "  Bicycle insurance  ",
                "amount",
                180,
                "currency",
                "PLN",
                "dueDate",
                "2026-03-25",
                "methodId",
                method,
                "note",
                "  once  ",
                "tagIds",
                List.of(home));

        // when
        MvcResult created = postJson(owner, OCCURRENCES_PATH, request);
        JsonNode oneOff = json(created);
        String id = text(oneOff, "id");
        String rent = service(owner, "Rent");
        String rentPeriod = occurrenceOf(owner, rent, "2026-03-10");
        MvcResult scheduled = remove(owner, rentPeriod);
        MvcResult removed = remove(owner, id);

        // then
        assertThat(statusOf(created)).isEqualTo(201);
        assertThat(headerOf(created, HttpHeaders.LOCATION)).isEqualTo(OCCURRENCES_PATH + "/" + id);
        assertThat(text(oneOff, "origin")).isEqualTo("ONE_OFF");
        assertThat(text(oneOff, "title")).isEqualTo("Bicycle insurance");
        assertThat(text(oneOff, "status")).isEqualTo("EXPECTED");
        assertThat(text(oneOff, "note")).isEqualTo("once");
        assertThat(isNull(oneOff, "service")).isTrue();
        assertThat(isNull(oneOff, "provider")).isTrue();
        assertThat(textAt(oneOff, "tags", 0, "name")).isEqualTo("Home");
        assertThat(textAt(oneOff, "suggestedMethod", "name")).isEqualTo("Cash");
        assertThat(text(oneOff, "dashboardMonth")).isEqualTo("2026-03");
        assertThat(statusOf(scheduled)).isEqualTo(CONFLICT);
        assertThat(codeOf(scheduled)).isEqualTo("OCCURRENCE_NOT_ONE_OFF");
        assertThat(statusOf(removed)).isEqualTo(204);
        assertThat(fetchedStatus(owner, id)).isEqualTo(NOT_FOUND);
        assertThat(count("payment_occurrence_tag", "occurrence_id", id)).isZero();
    }

    @Test
    void aOneOffPaymentWithoutADateWaitsForAnInvoiceAndBelongsToNoMonth() throws Exception {
        // given
        Person owner = owner();

        // when
        JsonNode oneOff = createdOneOff(owner, "title", "Unknown bill");
        MvcResult noCurrency = createOneOff(owner, body("title", "Bill", "amount", 10));
        MvcResult blank = createOneOff(owner, body("title", "   "));

        // then
        assertThat(text(oneOff, "status")).isEqualTo("AWAITING_INVOICE");
        assertThat(text(oneOff, "bucket")).isEqualTo("AWAITING_INVOICE");
        assertThat(isNull(oneOff, "dashboardMonth")).isTrue();
        assertThat(isNull(oneOff, "amount")).isTrue();
        assertThat(codeOf(noCurrency)).isEqualTo("OCCURRENCE_CURRENCY_REQUIRED");
        assertThat(codeOf(blank)).isEqualTo("OCCURRENCE_TITLE_INVALID");
    }

    @Test
    void anAdditionalPaymentInheritsTheTagsAndTheCurrencyOfItsServiceAndStaysOutsideTheRhythm() throws Exception {
        // given
        Person owner = owner();
        UUID home = tag(owner, "Home");
        String serviceId = service(owner, "Water", "tagIds", List.of(home), "currency", "EUR", "defaultAmount", 1);
        history(owner, serviceId);

        // when
        MvcResult created =
                addToService(owner, serviceId, body("title", "Meter swap", "amount", 40, "dueDate", "2026-03-18"));

        JsonNode additional = json(created);
        JsonNode generated = json(history(owner, serviceId));

        // then
        assertThat(statusOf(created)).as(bodyOf(created)).isEqualTo(201);
        assertThat(text(additional, "origin")).isEqualTo("ADDITIONAL");
        assertThat(text(additional, "currency")).isEqualTo("EUR");
        assertThat(isNull(additional, "expectedDate")).isTrue();
        assertThat(textAt(additional, "service", "id")).isEqualTo(serviceId);
        assertThat(textAt(additional, "tags", 0, "name")).isEqualTo("Home");
        assertThat(generated.path("items")).hasSize(4);
        String additionalId = text(additional, "id");
        assertThat(count("payment_occurrence_tag", "occurrence_id", additionalId))
                .isZero();
    }

    @Test
    void theDetailsCarryEverythingTheScreenNeedsInOneRequest() throws Exception {
        // given
        Person owner = owner();
        UUID home = tag(owner, "Home");
        UUID method = method(owner, "Main card");
        Map<String, Object> provider = body(
                "url",
                "https://provider.example.com",
                "recipient",
                "Example Co-op",
                "accountNumber",
                "PL00 0000",
                "transferTitle",
                "Rent 03");

        String serviceId = service(
                owner,
                "Rent",
                "tagIds",
                List.of(home),
                "defaultMethodId",
                method,
                "provider",
                provider,
                "settleMode",
                "AUTO",
                "defaultAmount",
                2450,
                "currency",
                "PLN");

        String id = occurrenceOf(owner, serviceId, "2026-03-10");

        // when
        MvcResult result = fetch(owner, id);

        // then
        JsonNode details = json(result);
        assertThat(text(details, "title")).isEqualTo("Rent");
        assertThat(textAt(details, "service", "title")).isEqualTo("Rent");
        assertThat(text(details, "serviceSettleMode")).isEqualTo("AUTO");
        assertThat(textAt(details, "provider", "recipient")).isEqualTo("Example Co-op");
        assertThat(textAt(details, "provider", "accountNumber")).isEqualTo("PL00 0000");
        assertThat(textAt(details, "provider", "transferTitle")).isEqualTo("Rent 03");
        assertThat(textAt(details, "provider", "url")).isEqualTo("https://provider.example.com");
        assertThat(textAt(details, "suggestedMethod", "name")).isEqualTo("Main card");
        assertThat(isNull(details, "chosenMethod")).isTrue();
        assertThat(textAt(details, "tags", 0, "name")).isEqualTo("Home");
        assertThat(text(details, "bucket")).isEqualTo("DUE");
        assertThat(text(details, "dashboardMonth")).isEqualTo("2026-03");
        assertThat(flagAt(details, "overdue")).isFalse();
        assertThat(decimalAt(details, "amount")).isEqualByComparingTo("2450");
    }

    @Test
    void theDetailsRunTheSameNumberOfQueriesWhateverTheTagsAndTheMethods() throws Exception {
        // given
        Person owner = owner();
        UUID method = method(owner, "Card");
        UUID first = tag(owner, "First");
        String small = service(owner, "Small", "tagIds", List.of(first), "defaultMethodId", method);
        UUID second = tag(owner, "Second");
        UUID third = tag(owner, "Third");
        String large = service(owner, "Large", "tagIds", List.of(first, second, third), "defaultMethodId", method);
        String smallId = occurrenceOf(owner, small, "2026-03-10");
        String largeId = occurrenceOf(owner, large, "2026-03-10");
        payWithMethod(owner, largeId, 1, method);
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);

        // when
        counting.reset();
        fetch(owner, smallId);
        int one = counting.selectCount();
        counting.reset();
        fetch(owner, largeId);
        int many = counting.selectCount();

        // then
        assertThat(many).isEqualTo(one).isGreaterThan(0);
    }

    @Test
    void theChosenMethodIsSuggestedBeforeTheDefaultOfTheServiceAndUsedBySettling() throws Exception {
        // given
        Person owner = owner();
        UUID byDefault = method(owner, "Default");
        UUID chosen = method(owner, "Chosen");
        String serviceId = service(owner, "Phone", "defaultMethodId", byDefault);
        history(owner, serviceId);
        String additional = text(
                addedToService(owner, serviceId, "title", "Extra", "methodId", chosen, "dueDate", "2026-03-20"), "id");

        String scheduled = occurrenceOf(owner, serviceId, "2026-03-10");

        // when
        JsonNode extra = fetched(owner, additional);
        JsonNode regular = fetched(owner, scheduled);
        JsonNode paidExtra = settled(owner, additional, "status", "PAID_MANUAL", "amount", 5, "currency", "PLN");
        JsonNode paidRegular = settled(owner, scheduled, "status", "PAID_MANUAL", "amount", 5, "currency", "PLN");

        // then
        assertThat(textAt(extra, "suggestedMethod", "name")).isEqualTo("Chosen");
        assertThat(textAt(extra, "chosenMethod", "name")).isEqualTo("Chosen");
        assertThat(textAt(regular, "suggestedMethod", "name")).isEqualTo("Default");
        assertThat(textAt(paidExtra, "settledMethod", "name")).isEqualTo("Chosen");
        assertThat(textAt(paidRegular, "settledMethod", "name")).isEqualTo("Default");
    }

    @Test
    void anExplicitMethodIsUsedAndARetiredOrForeignOneIsRefused() throws Exception {
        // given
        Person owner = owner();
        Person other = owner();
        UUID mine = method(owner, "Mine");
        UUID retired = method(owner, "Old");
        jdbc().sql("update payment_method set retired = true where id = ?")
                .param(retired)
                .update();

        UUID foreign = method(other, "Foreign");
        String serviceId = service(owner, "Phone");
        String id = occurrenceOf(owner, serviceId, "2026-03-10");
        Map<String, Object> paid = body("status", "PAID_MANUAL", "amount", 5, "currency", "PLN");

        // when
        MvcResult retiredResult = settle(owner, id, withMethod(paid, retired));
        MvcResult foreignResult = settle(owner, id, withMethod(paid, foreign));
        MvcResult settledResult = settle(owner, id, withMethod(paid, mine));
        JsonNode settled = json(settledResult);

        // then
        assertThat(statusOf(retiredResult)).isEqualTo(BAD_REQUEST);
        assertThat(codeOf(retiredResult)).isEqualTo("PAYMENT_METHOD_RETIRED");
        assertThat(statusOf(foreignResult)).isEqualTo(NOT_FOUND);
        assertThat(codeOf(foreignResult)).isEqualTo("PAYMENT_METHOD_NOT_FOUND");
        assertThat(textAt(settled, "settledMethod", "name")).isEqualTo("Mine");
    }

    @Test
    void aSingleUseCardIsRetiredBySettlingAndAGivenSecondSettlementIsRefusedUntilItIsReopened() throws Exception {
        // given
        Person owner = owner();
        UUID card = singleUseCard(owner);
        String first = oneOff(owner, "First");
        String second = oneOff(owner, "Second");
        Map<String, Object> paid = withMethod(body("status", "PAID_MANUAL", "amount", 5, "currency", "PLN"), card);

        // when
        JsonNode settled = json(settle(owner, first, paid));
        JsonNode retired = json(getMethod(owner, card));
        MvcResult secondTry = settle(owner, second, paid);
        JsonNode reopened = json(reopen(owner, first));
        JsonNode restored = json(getMethod(owner, card));
        MvcResult secondAfterReopen = settle(owner, second, paid);

        // then
        assertThat(textAt(settled, "settledMethod", "name")).isEqualTo("Virtual");
        assertThat(flagAt(retired, "retired")).isTrue();
        assertThat(flagAt(retired, "identityLocked")).isTrue();
        assertThat(isNull(retired, "usedAt")).isFalse();
        assertThat(instantAt(retired, "usedAt")).isEqualTo(instantAt(settled, "paidAt"));
        assertThat(statusOf(secondTry)).isEqualTo(CONFLICT);
        assertThat(codeOf(secondTry)).isEqualTo("PAYMENT_METHOD_SINGLE_USE_SPENT");
        assertThat(text(reopened, "status")).isEqualTo("EXPECTED");
        assertThat(isNull(reopened, "settledMethod")).isTrue();
        assertThat(flagAt(restored, "retired")).isFalse();
        assertThat(flagAt(restored, "identityLocked")).isFalse();
        assertThat(isNull(restored, "usedAt")).isTrue();
        assertThat(statusOf(secondAfterReopen)).isEqualTo(200);
    }

    @Test
    void reopeningDoesNotBringBackASingleUseCardThePersonRetiredThemselves() throws Exception {
        // given
        Person owner = owner();
        UUID card = singleUseCard(owner);
        String id = oneOff(owner, "Once");
        payWithMethod(owner, id, 5, card);
        deleteMethod(owner, card);

        // when
        reopen(owner, id);

        // then
        JsonNode method = json(getMethod(owner, card));
        assertThat(flagAt(method, "retired")).isTrue();
        assertThat(retiredByUse(card)).isFalse();
    }

    @Test
    void aMethodUsedInASettlementKeepsItsCardIdentityButNotItsName() throws Exception {
        // given
        Person owner = owner();
        String methodId = createdMethodId(owner, card("Main", "4242", 2030, 5));
        UUID methodUuid = UUID.fromString(methodId);
        JsonNode before = json(getMethod(owner, methodUuid));
        assertThat(flag(before, "identityLocked")).isFalse();
        String id = oneOff(owner, "Pay");
        payWithMethod(owner, id, 5, methodUuid);

        // when
        MvcResult digits = updateMethod(owner, methodId, card("Main", "1111", 2030, 5));
        MvcResult expiry = updateMethod(owner, methodId, card("Main", "4242", 2031, 5));
        MvcResult clearedDigits = updateMethod(owner, methodId, card("Main", null, 2030, 5));
        MvcResult clearedExpiry = updateMethod(owner, methodId, card("Main", "4242", null, null));
        MvcResult otherType = updateMethod(owner, methodId, body("type", "CASH", "name", "Main"));
        Map<String, Object> single = card("Main", "4242", 2030, 5);
        single.put("singleUse", true);
        MvcResult singleUse = updateMethod(owner, methodId, single);
        MvcResult renamed = updateMethod(owner, methodId, card("Renamed", "4242", 2030, 5));
        JsonNode locked = json(getMethod(owner, methodUuid));
        reopen(owner, id);
        MvcResult afterReopen = updateMethod(owner, methodId, card("Renamed", "1111", 2031, 6));

        // then
        assertThat(List.of(digits, expiry, clearedDigits, clearedExpiry, otherType, singleUse))
                .allSatisfy(result -> {
                    assertThat(statusOf(result)).isEqualTo(CONFLICT);
                    assertThat(codeOf(result)).isEqualTo("PAYMENT_METHOD_IN_USE");
                });

        assertThat(pointerOf(digits)).isEqualTo("/lastFour");
        assertThat(pointerOf(otherType)).isEqualTo("/type");
        assertThat(pointerOf(singleUse)).isEqualTo("/singleUse");
        assertThat(statusOf(renamed)).as(bodyOf(renamed)).isEqualTo(200);
        assertThat(fieldOf(renamed, "name")).isEqualTo("Renamed");
        assertThat(flag(locked, "identityLocked")).isTrue();
        assertThat(statusOf(afterReopen))
                .as("the history is gone with the reopening")
                .isEqualTo(200);
    }

    @Test
    void deletingAMethodThatOnlyAnUnsettledPaymentChoseRetiresItInsteadOfBreakingTheReference() throws Exception {
        // given
        Person owner = owner();
        UUID chosen = method(owner, "Chosen");
        MvcResult created = createOneOff(owner, body("title", "Bill", "methodId", chosen));
        String id = fieldOf(created, "id");
        UUID unused = method(owner, "Unused");

        // when
        MvcResult retired = deleteMethod(owner, chosen);
        MvcResult removed = deleteMethod(owner, unused);

        // then
        assertThat(statusOf(retired)).isEqualTo(204);
        assertThat(statusOf(removed)).isEqualTo(204);
        JsonNode method = json(getMethod(owner, chosen));
        assertThat(flagAt(method, "retired")).isTrue();
        MvcResult unusedAfter = getMethod(owner, unused);
        assertThat(statusOf(unusedAfter)).isEqualTo(NOT_FOUND);
        JsonNode details = fetched(owner, id);
        assertThat(textAt(details, "chosenMethod", "name")).isEqualTo("Chosen");
        assertThat(flagAt(details, "chosenMethod", "retired")).isTrue();
    }

    @Test
    void aRetiredMethodThatWasUsedStaysInTheHistoryWhenItIsDeleted() throws Exception {
        // given
        Person owner = owner();
        UUID used = method(owner, "Used");
        String id = oneOff(owner, "Paid");
        payWithMethod(owner, id, 5, used);

        // when
        MvcResult deleted = deleteMethod(owner, used);

        // then
        assertThat(statusOf(deleted)).isEqualTo(204);
        JsonNode details = fetched(owner, id);
        assertThat(textAt(details, "settledMethod", "name")).isEqualTo("Used");
        assertThat(flagAt(details, "settledMethod", "retired")).isTrue();
    }

    @Test
    void theMethodListRunsTheSameNumberOfQueriesWhateverTheNumberOfUsedMethods() throws Exception {
        // given
        Person owner = owner();
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);
        createMethod(owner, card("One", "1111", 2030, 5));
        counting.reset();
        listMethods(owner);
        int one = counting.selectCount();
        for (int index = 0; index < MANY; index++) {
            Map<String, Object> cardBody = card("Card " + index, "2222", 2030, 5);
            String usedId = createdMethodId(owner, cardBody);
            UUID used = UUID.fromString(usedId);
            String payment = oneOff(owner, "Pay " + index);
            payWithMethod(owner, payment, 5, used);
        }

        counting.reset();

        // when
        JsonNode page = json(listMethods(owner));
        int many = counting.selectCount();

        // then
        assertThat(many).isEqualTo(one);
        assertThat(page.path("items")).hasSize(MANY + 1);
    }

    @Test
    void automaticSettlingSettlesOnlyDueRowsOfAutoServicesAndKeepsAnUnknownAmount() throws Exception {
        // given
        Person owner = owner();
        UUID method = method(owner, "Auto card");
        String auto = service(owner, "Internet", "settleMode", "AUTO", "defaultMethodId", method);
        String manual = service(owner, "Manual");
        String waiting =
                service(owner, "Gas", "settleMode", "AUTO", "schedule", schedule("2026-03-01", "UNTIL_INVOICE"));

        history(owner, auto);
        history(owner, manual);
        history(owner, waiting);
        String tomorrow = text(addedToService(owner, auto, "title", "Later", "dueDate", "2026-03-11"), "id");

        // when
        AutoSettleResult result = bean(OccurrenceService.class).autoSettle(owner.id());
        AutoSettleResult second = bean(OccurrenceService.class).autoSettle(owner.id());

        // then
        assertThat(result.settled())
                .as("the three periods of the auto service that are due")
                .isEqualTo(3);

        assertThat(result.more()).isFalse();
        assertThat(second.settled()).isZero();
        String autoToday = occurrenceOf(owner, auto, "2026-03-10");
        JsonNode today = fetched(owner, autoToday);
        assertThat(text(today, "status")).isEqualTo("AUTO_SETTLED");
        assertThat(isNull(today, "amount"))
                .as("an unknown amount stays unknown")
                .isTrue();

        assertThat(textAt(today, "settledMethod", "name")).isEqualTo("Auto card");
        var zone = bean(ProfileService.class).effectiveZone(owner.id());
        Instant dueStart = LocalDate.of(2026, 3, 10).atStartOfDay(zone).toInstant();
        assertThat(instantAt(today, "paidAt")).isEqualTo(dueStart);
        assertThat(fetchedField(owner, tomorrow, "status")).isEqualTo("EXPECTED");
        String manualToday = occurrenceOf(owner, manual, "2026-03-10");
        String waitingFirst = occurrenceOf(owner, waiting, "2026-03-01");
        assertThat(fetchedField(owner, manualToday, "status")).isEqualTo("EXPECTED");
        assertThat(fetchedField(owner, waitingFirst, "status")).isEqualTo("AWAITING_INVOICE");
    }

    @Test
    void anAutoSettledPaymentCanBeReopenedAndASettlementAfterAutoIsRefused() throws Exception {
        // given
        Person owner = owner();
        String auto = service(owner, "Internet", "settleMode", "AUTO", "defaultAmount", 89, "currency", "PLN");
        String id = occurrenceOf(owner, auto, "2026-03-10");
        bean(OccurrenceService.class).autoSettle(owner.id());

        // when
        MvcResult manual = settle(owner, id, body("status", "PAID_MANUAL", "amount", 1, "currency", "PLN"));
        JsonNode reopened = json(reopen(owner, id));

        // then
        assertThat(statusOf(manual)).isEqualTo(CONFLICT);
        assertThat(codeOf(manual)).isEqualTo("OCCURRENCE_ALREADY_SETTLED");
        assertThat(text(reopened, "status")).isEqualTo("EXPECTED");
        assertThat(decimalAt(reopened, "amount")).isEqualByComparingTo("89");
    }

    @Test
    void oneAutomaticRunSettlesAtMostTheBatchAndTheNextOneContinues() throws Exception {
        // given
        Person owner = owner();
        String daily = service(owner, "Daily", "settleMode", "AUTO", "schedule", dailySchedule("2026-02-27"));
        history(owner, daily);

        // when
        AutoSettleResult first = bean(OccurrenceService.class).autoSettle(owner.id());
        AutoSettleResult second = bean(OccurrenceService.class).autoSettle(owner.id());

        // then
        assertThat(first.settled()).isEqualTo(BATCH);
        assertThat(first.more()).isTrue();
        assertThat(second.settled()).isEqualTo(DUE_ROWS - BATCH);
        assertThat(second.more()).isFalse();
    }

    @Test
    void theTagCatalogCountsTheTagsOfServicesAndOneOffPaymentsInOneQuery() throws Exception {
        // given
        Person owner = owner();
        UUID shared = tag(owner, "Shared");
        UUID alone = tag(owner, "Alone");
        service(owner, "Rent", "tagIds", List.of(shared));
        List<UUID> both = List.of(shared, alone);
        createOneOff(owner, body("title", "Once", "tagIds", both));
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);

        // when
        counting.reset();
        JsonNode tags = listTags(owner);
        int queries = counting.selectCount();
        tag(owner, "Another");
        counting.reset();
        listTags(owner);

        // then
        Map<String, Integer> usage = new LinkedHashMap<>();
        tags.path("items").forEach(item -> usage.put(text(item, "name"), intAt(item, "usageCount")));
        assertThat(usage).containsEntry("Shared", 2).containsEntry("Alone", 1);
        assertThat(counting.selectCount()).isEqualTo(queries);
    }

    @Test
    void anotherPersonReadsAndChangesNothing() throws Exception {
        // given
        Person owner = owner();
        Person other = owner();
        String serviceId = service(owner, "Private");
        String id = occurrenceOf(owner, serviceId, "2026-03-10");
        String oneOff = oneOff(owner, "Mine");
        UUID foreignTag = tag(other, "Theirs");
        Map<String, Object> paid = body("status", "PAID_MANUAL", "amount", 1, "currency", "PLN");

        // when
        List<MvcResult> results = new ArrayList<>();
        results.add(fetch(other, id));
        results.add(settle(other, id, paid));
        results.add(reopen(other, id));
        Map<String, Object> correction = body("amount", 1, "currency", "PLN");
        results.add(correct(other, id, correction));
        results.add(remove(other, oneOff));
        Map<String, Object> extra = body("title", "Extra");
        results.add(addToService(other, serviceId, extra));
        List<UUID> foreignTags = List.of(foreignTag);
        MvcResult foreignTagResult = createOneOff(owner, body("title", "Tagged", "tagIds", foreignTags));

        // then
        for (MvcResult result : results) {
            assertThat(statusOf(result)).isEqualTo(NOT_FOUND);
        }

        assertThat(statusOf(foreignTagResult)).isEqualTo(NOT_FOUND);
        assertThat(fetchedField(owner, id, "status")).isEqualTo("EXPECTED");
        assertThat(fetchedStatus(owner, oneOff)).isEqualTo(200);
        assertThat(rowCount(serviceId)).isEqualTo(3);
    }

    private Person owner() {
        return person("payment-occurrence-" + UUID.randomUUID());
    }

    private static Map<String, Object> body(Object... pairs) {
        Map<String, Object> body = new LinkedHashMap<>();
        for (int index = 0; index < pairs.length; index += 2) {
            body.put((String) pairs[index], pairs[index + 1]);
        }

        return body;
    }

    private static Map<String, Object> withMethod(Map<String, Object> body, UUID method) {
        Map<String, Object> copy = new LinkedHashMap<>(body);
        copy.put("methodId", method);

        return copy;
    }

    private static Map<String, Object> schedule(String anchor, String variant) {
        return body("anchor", anchor, "unit", "MONTHS", "interval", 1, "variant", variant);
    }

    private static Map<String, Object> dailySchedule(String anchor) {
        return body("anchor", anchor, "unit", "DAYS", "interval", 1, "variant", "FIXED_DAY");
    }

    /** Creates a monthly bill from 10 January; the pairs add fields or replace the defaults. */
    private String service(Person owner, String title, Object... fields) throws Exception {
        Map<String, Object> body =
                body("type", "BILL", "title", title, "schedule", schedule("2026-01-10", "FIXED_DAY"));

        for (int index = 0; index < fields.length; index += 2) {
            body.put((String) fields[index], fields[index + 1]);
        }

        MvcResult result = postJson(owner, SERVICES_PATH, body);
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(201);

        return fieldOf(result, "id");
    }

    private MvcResult history(Person owner, String serviceId) throws Exception {
        var request = get(SERVICES_PATH + "/{id}/occurrences", serviceId)
                .param("size", "50")
                .with(login(owner));

        return perform(request);
    }

    /** The id of the occurrence of the period; the history read generates the periods that have come. */
    private String occurrenceOf(Person owner, String serviceId, String period) throws Exception {
        JsonNode page = json(history(owner, serviceId));
        for (JsonNode item : page.path("items")) {
            if (period.equals(text(item, "expectedDate"))) {
                return text(item, "id");
            }
        }

        throw new AssertionError("no occurrence of " + period);
    }

    private String oneOff(Person owner, String title) throws Exception {
        Map<String, Object> body = body("title", title, "dueDate", "2026-03-20");
        MvcResult result = postJson(owner, OCCURRENCES_PATH, body);
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(201);

        return fieldOf(result, "id");
    }

    private MvcResult fetch(Person owner, String id) throws Exception {
        var request = get(OCCURRENCE_PATH, id).with(login(owner));
        return perform(request);
    }

    private JsonNode fetched(Person owner, String id) throws Exception {
        MvcResult result = fetch(owner, id);
        return json(result);
    }

    private String fetchedField(Person owner, String id, String field) throws Exception {
        JsonNode occurrence = fetched(owner, id);
        return text(occurrence, field);
    }

    private int fetchedStatus(Person owner, String id) throws Exception {
        MvcResult result = fetch(owner, id);
        return statusOf(result);
    }

    private MvcResult settle(Person owner, String id, Map<String, Object> body) throws Exception {
        return postJson(owner, OCCURRENCE_PATH.replace("{id}", id) + "/settle", body);
    }

    /** The answer of settling with the given pairs as the body. */
    private JsonNode settled(Person owner, String id, Object... pairs) throws Exception {
        Map<String, Object> body = body(pairs);
        MvcResult result = settle(owner, id, body);

        return json(result);
    }

    /** Settles as paid with the method: the amount is the given one and the currency is PLN. */
    private MvcResult payWithMethod(Person owner, String id, int amount, UUID method) throws Exception {
        Map<String, Object> paid = body("status", "PAID_MANUAL", "amount", amount, "currency", "PLN");
        return settle(owner, id, withMethod(paid, method));
    }

    private MvcResult reopen(Person owner, String id) throws Exception {
        var request = post(OCCURRENCE_PATH + "/reopen", id).with(login(owner)).with(csrf());
        return perform(request);
    }

    private MvcResult correct(Person owner, String id, Map<String, Object> body) throws Exception {
        return putJson(owner, OCCURRENCE_PATH.replace("{id}", id), body);
    }

    /** The answer of correcting with the given pairs as the body. */
    private JsonNode corrected(Person owner, String id, Object... pairs) throws Exception {
        Map<String, Object> body = body(pairs);
        MvcResult result = correct(owner, id, body);

        return json(result);
    }

    private MvcResult remove(Person owner, String id) throws Exception {
        var request = delete(OCCURRENCE_PATH, id).with(login(owner)).with(csrf());
        return perform(request);
    }

    private MvcResult getMethod(Person owner, UUID id) throws Exception {
        var request = get(METHODS_PATH + "/{id}", id).with(login(owner));
        return perform(request);
    }

    private MvcResult deleteMethod(Person owner, UUID id) throws Exception {
        var request = delete(METHODS_PATH + "/{id}", id).with(login(owner)).with(csrf());
        return perform(request);
    }

    private MvcResult listMethods(Person owner) throws Exception {
        var request = get(METHODS_PATH).with(login(owner));
        return perform(request);
    }

    private JsonNode listTags(Person owner) throws Exception {
        var request = get(TAGS_PATH).with(login(owner));
        MvcResult result = perform(request);

        return json(result);
    }

    private JsonNode fetchedService(Person owner, String serviceId) throws Exception {
        var request = get(SERVICES_PATH + "/{id}", serviceId).with(login(owner));
        MvcResult result = perform(request);

        return json(result);
    }

    private MvcResult addToService(Person owner, String serviceId, Map<String, Object> body) throws Exception {
        return postJson(owner, SERVICES_PATH + "/" + serviceId + "/occurrences", body);
    }

    private JsonNode createdOneOff(Person owner, Object... pairs) throws Exception {
        Map<String, Object> body = body(pairs);
        MvcResult result = createOneOff(owner, body);

        return json(result);
    }

    private JsonNode addedToService(Person owner, String serviceId, Object... pairs) throws Exception {
        Map<String, Object> body = body(pairs);
        MvcResult result = addToService(owner, serviceId, body);

        return json(result);
    }

    private MvcResult createOneOff(Person owner, Map<String, Object> body) throws Exception {
        return postJson(owner, OCCURRENCES_PATH, body);
    }

    private MvcResult createMethod(Person owner, Map<String, Object> body) throws Exception {
        return postJson(owner, METHODS_PATH, body);
    }

    private MvcResult updateMethod(Person owner, String id, Map<String, Object> body) throws Exception {
        return putJson(owner, METHODS_PATH + "/" + id, body);
    }

    private MvcResult postJson(Person owner, String path, Map<String, Object> body) throws Exception {
        String json = MAPPER.writeValueAsString(body);
        var request = post(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json);

        return perform(request);
    }

    private MvcResult putJson(Person owner, String path, Map<String, Object> body) throws Exception {
        String json = MAPPER.writeValueAsString(body);
        var request = put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json);

        return perform(request);
    }

    private static Map<String, Object> card(
            String name, @Nullable String lastFour, @Nullable Integer year, @Nullable Integer month) {
        Map<String, Object> body = body("type", "CARD", "name", name);
        body.put("lastFour", lastFour);
        body.put("expiryYear", year);
        body.put("expiryMonth", month);

        return body;
    }

    private UUID method(Person owner, String name) {
        var draft = new PaymentMethodDraft(PaymentMethodType.CASH, name, false, null, null, null, null, null);
        return bean(PaymentMethodService.class).create(owner.id(), draft).id();
    }

    private UUID singleUseCard(Person owner) {
        var draft = new PaymentMethodDraft(PaymentMethodType.CARD, "Virtual", true, "9021", null, null, null, null);
        return bean(PaymentMethodService.class).create(owner.id(), draft).id();
    }

    private UUID tag(Person owner, String name) {
        return bean(TagService.class)
                .create(owner.id(), new TagDraft(name, null))
                .id();
    }

    private long rowCount(String serviceId) {
        return count("payment_occurrence", "service_id", serviceId);
    }

    private long count(String table, String column, String id) {
        return jdbc().sql("select count(*) from " + table + " where " + column + " = ?")
                .param(UUID.fromString(id))
                .query(Long.class)
                .single();
    }

    private boolean retiredByUse(UUID method) {
        Boolean retired = jdbc().sql("select retired_by_use from payment_method where id = ?")
                .param(method)
                .query(Boolean.class)
                .single();

        return Boolean.TRUE.equals(retired);
    }

    private static String codeOf(MvcResult result) throws Exception {
        return fieldOf(result, "code").toUpperCase(Locale.ROOT);
    }

    private static String pointerOf(MvcResult result) throws Exception {
        JsonNode body = json(result);
        return textAt(body, "errors", 0, "pointer");
    }

    private static Instant instantAt(JsonNode root, String field) {
        return Instant.parse(text(root, field));
    }

    private String createdMethodId(Person owner, Map<String, Object> body) throws Exception {
        MvcResult result = createMethod(owner, body);
        return fieldOf(result, "id");
    }

    private static String fieldOf(MvcResult result, String field) throws Exception {
        JsonNode body = json(result);
        return text(body, field);
    }

    private static JsonNode at(JsonNode root, Object... path) {
        JsonNode node = root;
        for (Object step : path) {
            node = step instanceof Integer index ? node.path(index) : node.path((String) step);
        }

        return node;
    }

    private static int intAt(JsonNode root, Object... path) {
        return at(root, path).asInt();
    }

    private static String textAt(JsonNode root, Object... path) {
        return at(root, path).asString();
    }

    private static boolean flagAt(JsonNode root, Object... path) {
        return at(root, path).asBoolean();
    }

    private static java.math.BigDecimal decimalAt(JsonNode root, Object... path) {
        return at(root, path).decimalValue();
    }

    private static boolean flag(JsonNode node, String field) {
        return node.path(field).asBoolean();
    }

    private static String text(JsonNode node, String field) {
        return node.path(field).asString();
    }

    private static boolean isNull(JsonNode node, String field) {
        return node.path(field).isNull() || node.path(field).isMissingNode();
    }

    private static JsonNode json(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }
}
