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
        assertThat(paid.path("amount").decimalValue()).isEqualByComparingTo("0");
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
        JsonNode paid = json(settle(owner, id, body("status", "PAID_MANUAL", "amount", 12.5, "paidAt", paidAt)));

        // then
        assertThat(text(paid, "currency")).isEqualTo("EUR");
        assertThat(Instant.parse(text(paid, "paidAt"))).isEqualTo(Instant.parse(paidAt));
        assertThat(paid.path("amount").decimalValue()).isEqualByComparingTo("12.50");
    }

    @Test
    void skippingIsNotPayingZeroAndReopeningRestoresTheKnownAmount() throws Exception {
        // given
        Person owner = owner();
        String id = occurrenceOf(owner, service(owner, "Press", "defaultAmount", 30, "currency", "PLN"), "2026-03-10");

        // when
        JsonNode skipped = json(settle(owner, id, body("status", "SKIPPED")));
        JsonNode reopened = json(reopen(owner, id));

        // then
        assertThat(text(skipped, "status")).isEqualTo("SKIPPED");
        assertThat(text(skipped, "bucket")).isEqualTo("SKIPPED");
        assertThat(skipped.path("amount").decimalValue()).isEqualByComparingTo("30");
        assertThat(isNull(skipped, "paidAt")).isTrue();
        assertThat(text(reopened, "status")).isEqualTo("EXPECTED");
        assertThat(reopened.path("amount").decimalValue()).isEqualByComparingTo("30");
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
        assertThat(reopened.path("amount").decimalValue()).isEqualByComparingTo("0");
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
        JsonNode stored = json(fetch(owner, id));
        assertThat(text(stored, "status")).isEqualTo("PAID_MANUAL");
        assertThat(stored.path("amount").decimalValue()).isEqualByComparingTo("100");
    }

    @Test
    void aRowWaitingForAnInvoiceStaysTheSameRecordWhenADueDateAppears() throws Exception {
        // given
        Person owner = owner();
        String serviceId = service(owner, "Electricity", "schedule", schedule("2026-03-01", "UNTIL_INVOICE"));
        String id = occurrenceOf(owner, serviceId, "2026-03-01");
        JsonNode before = json(fetch(owner, id));
        JsonNode serviceBefore =
                json(perform(get(SERVICES_PATH + "/{id}", serviceId).with(login(owner))));

        // when
        JsonNode dated = json(correct(owner, id, body("amount", 186.4, "currency", "PLN", "dueDate", "2026-03-20")));
        JsonNode undated = json(correct(owner, id, body("amount", 186.4, "currency", "PLN")));

        // then
        assertThat(text(before, "status")).isEqualTo("AWAITING_INVOICE");
        assertThat(text(dated, "id")).isEqualTo(id);
        assertThat(text(dated, "status")).isEqualTo("EXPECTED");
        assertThat(text(dated, "dueDate")).isEqualTo("2026-03-20");
        assertThat(text(dated, "expectedDate")).isEqualTo("2026-03-01");
        assertThat(text(undated, "id")).isEqualTo(id);
        assertThat(text(undated, "status")).isEqualTo("AWAITING_INVOICE");
        assertThat(isNull(undated, "dueDate")).isTrue();
        JsonNode serviceAfter =
                json(perform(get(SERVICES_PATH + "/{id}", serviceId).with(login(owner))));
        assertThat(serviceAfter.path("schedule")).isEqualTo(serviceBefore.path("schedule"));
        assertThat(rowCount(serviceId)).isEqualTo(1);
    }

    @Test
    void aCorrectionNeverMovesThePeriodOrTheRhythmOfTheService() throws Exception {
        // given
        Person owner = owner();
        String serviceId = service(owner, "Internet");
        String id = occurrenceOf(owner, serviceId, "2026-02-10");
        JsonNode serviceBefore =
                json(perform(get(SERVICES_PATH + "/{id}", serviceId).with(login(owner))));

        // when
        JsonNode corrected = json(correct(owner, id, body("amount", 89, "currency", "PLN", "dueDate", "2026-03-30")));
        JsonNode generated = json(history(owner, serviceId));

        // then
        assertThat(text(corrected, "expectedDate")).isEqualTo("2026-02-10");
        assertThat(text(corrected, "dueDate")).isEqualTo("2026-03-30");
        assertThat(corrected.path("overdue").asBoolean()).isFalse();
        assertThat(generated.path("items")).hasSize(3);
        JsonNode serviceAfter =
                json(perform(get(SERVICES_PATH + "/{id}", serviceId).with(login(owner))));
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
        JsonNode corrected = json(correct(owner, id, body("amount", 120, "currency", "PLN", "dueDate", "2026-03-12")));
        MvcResult invalid = correct(owner, id, body("amount", 1.234, "currency", "PLN"));

        // then
        assertThat(codeOf(cleared)).isEqualTo("OCCURRENCE_AMOUNT_REQUIRED");
        assertThat(text(corrected, "status")).isEqualTo("PAID_MANUAL");
        assertThat(corrected.path("amount").decimalValue()).isEqualByComparingTo("120");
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
        String waiting = occurrenceOf(
                owner, service(owner, "Gas", "schedule", schedule("2026-01-01", "UNTIL_INVOICE")), "2026-01-01");

        // when
        JsonNode overdue = json(fetch(owner, late));
        JsonNode due = json(fetch(owner, today));
        JsonNode invoice = json(fetch(owner, waiting));

        // then
        assertThat(overdue.path("overdue").asBoolean()).isTrue();
        assertThat(text(overdue, "bucket")).isEqualTo("OVERDUE");
        assertThat(text(overdue, "dashboardMonth")).isEqualTo("2026-02");
        assertThat(due.path("overdue").asBoolean()).isFalse();
        assertThat(text(due, "bucket")).isEqualTo("DUE");
        assertThat(invoice.path("overdue").asBoolean()).isFalse();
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
        MvcResult created = perform(post(OCCURRENCES_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(request)));
        JsonNode oneOff = json(created);
        String id = text(oneOff, "id");
        MvcResult scheduled = remove(owner, occurrenceOf(owner, service(owner, "Rent"), "2026-03-10"));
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
        assertThat(text(oneOff.path("tags").get(0), "name")).isEqualTo("Home");
        assertThat(text(oneOff.path("suggestedMethod"), "name")).isEqualTo("Cash");
        assertThat(text(oneOff, "dashboardMonth")).isEqualTo("2026-03");
        assertThat(statusOf(scheduled)).isEqualTo(CONFLICT);
        assertThat(codeOf(scheduled)).isEqualTo("OCCURRENCE_NOT_ONE_OFF");
        assertThat(statusOf(removed)).isEqualTo(204);
        assertThat(statusOf(fetch(owner, id))).isEqualTo(NOT_FOUND);
        assertThat(count("payment_occurrence_tag", "occurrence_id", id)).isZero();
    }

    @Test
    void aOneOffPaymentWithoutADateWaitsForAnInvoiceAndBelongsToNoMonth() throws Exception {
        // given
        Person owner = owner();

        // when
        JsonNode oneOff = json(perform(post(OCCURRENCES_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body("title", "Unknown bill")))));
        MvcResult noCurrency = perform(post(OCCURRENCES_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body("title", "Bill", "amount", 10))));
        MvcResult blank = perform(post(OCCURRENCES_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body("title", "   "))));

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
        MvcResult created = perform(post(SERVICES_PATH + "/{id}/occurrences", serviceId)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                        MAPPER.writeValueAsString(body("title", "Meter swap", "amount", 40, "dueDate", "2026-03-18"))));
        JsonNode additional = json(created);
        JsonNode generated = json(history(owner, serviceId));

        // then
        assertThat(statusOf(created)).as(bodyOf(created)).isEqualTo(201);
        assertThat(text(additional, "origin")).isEqualTo("ADDITIONAL");
        assertThat(text(additional, "currency")).isEqualTo("EUR");
        assertThat(isNull(additional, "expectedDate")).isTrue();
        assertThat(text(additional.path("service"), "id")).isEqualTo(serviceId);
        assertThat(text(additional.path("tags").get(0), "name")).isEqualTo("Home");
        assertThat(generated.path("items")).hasSize(4);
        assertThat(count("payment_occurrence_tag", "occurrence_id", text(additional, "id")))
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
        assertThat(text(details.path("service"), "title")).isEqualTo("Rent");
        assertThat(text(details, "serviceSettleMode")).isEqualTo("AUTO");
        assertThat(text(details.path("provider"), "recipient")).isEqualTo("Example Co-op");
        assertThat(text(details.path("provider"), "accountNumber")).isEqualTo("PL00 0000");
        assertThat(text(details.path("provider"), "transferTitle")).isEqualTo("Rent 03");
        assertThat(text(details.path("provider"), "url")).isEqualTo("https://provider.example.com");
        assertThat(text(details.path("suggestedMethod"), "name")).isEqualTo("Main card");
        assertThat(isNull(details, "chosenMethod")).isTrue();
        assertThat(text(details.path("tags").get(0), "name")).isEqualTo("Home");
        assertThat(text(details, "bucket")).isEqualTo("DUE");
        assertThat(text(details, "dashboardMonth")).isEqualTo("2026-03");
        assertThat(details.path("overdue").asBoolean()).isFalse();
        assertThat(details.path("amount").decimalValue()).isEqualByComparingTo("2450");
    }

    @Test
    void theDetailsRunTheSameNumberOfQueriesWhateverTheTagsAndTheMethods() throws Exception {
        // given
        Person owner = owner();
        UUID method = method(owner, "Card");
        UUID first = tag(owner, "First");
        String small = service(owner, "Small", "tagIds", List.of(first), "defaultMethodId", method);
        String large = service(
                owner,
                "Large",
                "tagIds",
                List.of(first, tag(owner, "Second"), tag(owner, "Third")),
                "defaultMethodId",
                method);
        String smallId = occurrenceOf(owner, small, "2026-03-10");
        String largeId = occurrenceOf(owner, large, "2026-03-10");
        settle(owner, largeId, withMethod(body("status", "PAID_MANUAL", "amount", 1, "currency", "PLN"), method));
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
                json(perform(post(SERVICES_PATH + "/{id}/occurrences", serviceId)
                        .with(login(owner))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(MAPPER.writeValueAsString(
                                body("title", "Extra", "methodId", chosen, "dueDate", "2026-03-20"))))),
                "id");
        String scheduled = occurrenceOf(owner, serviceId, "2026-03-10");

        // when
        JsonNode extra = json(fetch(owner, additional));
        JsonNode regular = json(fetch(owner, scheduled));
        JsonNode paidExtra =
                json(settle(owner, additional, body("status", "PAID_MANUAL", "amount", 5, "currency", "PLN")));
        JsonNode paidRegular =
                json(settle(owner, scheduled, body("status", "PAID_MANUAL", "amount", 5, "currency", "PLN")));

        // then
        assertThat(text(extra.path("suggestedMethod"), "name")).isEqualTo("Chosen");
        assertThat(text(extra.path("chosenMethod"), "name")).isEqualTo("Chosen");
        assertThat(text(regular.path("suggestedMethod"), "name")).isEqualTo("Default");
        assertThat(text(paidExtra.path("settledMethod"), "name")).isEqualTo("Chosen");
        assertThat(text(paidRegular.path("settledMethod"), "name")).isEqualTo("Default");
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
        JsonNode settled = json(settle(owner, id, withMethod(paid, mine)));

        // then
        assertThat(statusOf(retiredResult)).isEqualTo(BAD_REQUEST);
        assertThat(codeOf(retiredResult)).isEqualTo("PAYMENT_METHOD_RETIRED");
        assertThat(statusOf(foreignResult)).isEqualTo(NOT_FOUND);
        assertThat(codeOf(foreignResult)).isEqualTo("PAYMENT_METHOD_NOT_FOUND");
        assertThat(text(settled.path("settledMethod"), "name")).isEqualTo("Mine");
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
        assertThat(text(settled.path("settledMethod"), "name")).isEqualTo("Virtual");
        assertThat(retired.path("retired").asBoolean()).isTrue();
        assertThat(retired.path("identityLocked").asBoolean()).isTrue();
        assertThat(isNull(retired, "usedAt")).isFalse();
        assertThat(Instant.parse(text(retired, "usedAt"))).isEqualTo(Instant.parse(text(settled, "paidAt")));
        assertThat(statusOf(secondTry)).isEqualTo(CONFLICT);
        assertThat(codeOf(secondTry)).isEqualTo("PAYMENT_METHOD_SINGLE_USE_SPENT");
        assertThat(text(reopened, "status")).isEqualTo("EXPECTED");
        assertThat(isNull(reopened, "settledMethod")).isTrue();
        assertThat(restored.path("retired").asBoolean()).isFalse();
        assertThat(restored.path("identityLocked").asBoolean()).isFalse();
        assertThat(isNull(restored, "usedAt")).isTrue();
        assertThat(statusOf(secondAfterReopen)).isEqualTo(200);
    }

    @Test
    void reopeningDoesNotBringBackASingleUseCardThePersonRetiredThemselves() throws Exception {
        // given
        Person owner = owner();
        UUID card = singleUseCard(owner);
        String id = oneOff(owner, "Once");
        settle(owner, id, withMethod(body("status", "PAID_MANUAL", "amount", 5, "currency", "PLN"), card));
        perform(delete(METHODS_PATH + "/{id}", card).with(login(owner)).with(csrf()));

        // when
        reopen(owner, id);

        // then
        JsonNode method = json(getMethod(owner, card));
        assertThat(method.path("retired").asBoolean()).isTrue();
        assertThat(retiredByUse(card)).isFalse();
    }

    @Test
    void aMethodUsedInASettlementKeepsItsCardIdentityButNotItsName() throws Exception {
        // given
        Person owner = owner();
        String methodId = text(json(createMethod(owner, card("Main", "4242", 2030, 5))), "id");
        assertThat(flag(json(getMethod(owner, UUID.fromString(methodId))), "identityLocked"))
                .isFalse();
        String id = oneOff(owner, "Pay");
        settle(
                owner,
                id,
                withMethod(body("status", "PAID_MANUAL", "amount", 5, "currency", "PLN"), UUID.fromString(methodId)));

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
        JsonNode locked = json(getMethod(owner, UUID.fromString(methodId)));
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
        assertThat(text(json(renamed), "name")).isEqualTo("Renamed");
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
        MvcResult created = perform(post(OCCURRENCES_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body("title", "Bill", "methodId", chosen))));
        String id = text(json(created), "id");
        UUID unused = method(owner, "Unused");

        // when
        MvcResult retired = perform(
                delete(METHODS_PATH + "/{id}", chosen).with(login(owner)).with(csrf()));
        MvcResult removed = perform(
                delete(METHODS_PATH + "/{id}", unused).with(login(owner)).with(csrf()));

        // then
        assertThat(statusOf(retired)).isEqualTo(204);
        assertThat(statusOf(removed)).isEqualTo(204);
        JsonNode method = json(getMethod(owner, chosen));
        assertThat(method.path("retired").asBoolean()).isTrue();
        assertThat(statusOf(getMethod(owner, unused))).isEqualTo(NOT_FOUND);
        JsonNode details = json(fetch(owner, id));
        assertThat(text(details.path("chosenMethod"), "name")).isEqualTo("Chosen");
        assertThat(details.path("chosenMethod").path("retired").asBoolean()).isTrue();
    }

    @Test
    void aRetiredMethodThatWasUsedStaysInTheHistoryWhenItIsDeleted() throws Exception {
        // given
        Person owner = owner();
        UUID used = method(owner, "Used");
        String id = oneOff(owner, "Paid");
        settle(owner, id, withMethod(body("status", "PAID_MANUAL", "amount", 5, "currency", "PLN"), used));

        // when
        MvcResult deleted =
                perform(delete(METHODS_PATH + "/{id}", used).with(login(owner)).with(csrf()));

        // then
        assertThat(statusOf(deleted)).isEqualTo(204);
        JsonNode details = json(fetch(owner, id));
        assertThat(text(details.path("settledMethod"), "name")).isEqualTo("Used");
        assertThat(details.path("settledMethod").path("retired").asBoolean()).isTrue();
    }

    @Test
    void theMethodListRunsTheSameNumberOfQueriesWhateverTheNumberOfUsedMethods() throws Exception {
        // given
        Person owner = owner();
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);
        createMethod(owner, card("One", "1111", 2030, 5));
        counting.reset();
        perform(get(METHODS_PATH).with(login(owner)));
        int one = counting.selectCount();
        for (int index = 0; index < MANY; index++) {
            UUID used = UUID.fromString(text(json(createMethod(owner, card("Card " + index, "2222", 2030, 5))), "id"));
            settle(
                    owner,
                    oneOff(owner, "Pay " + index),
                    withMethod(body("status", "PAID_MANUAL", "amount", 5, "currency", "PLN"), used));
        }
        counting.reset();

        // when
        JsonNode page = json(perform(get(METHODS_PATH).with(login(owner))));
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
        String tomorrow = text(
                json(perform(post(SERVICES_PATH + "/{id}/occurrences", auto)
                        .with(login(owner))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(MAPPER.writeValueAsString(body("title", "Later", "dueDate", "2026-03-11"))))),
                "id");

        // when
        AutoSettleResult result = bean(OccurrenceService.class).autoSettle(owner.id());
        AutoSettleResult second = bean(OccurrenceService.class).autoSettle(owner.id());

        // then
        assertThat(result.settled())
                .as("the three periods of the auto service that are due")
                .isEqualTo(3);
        assertThat(result.more()).isFalse();
        assertThat(second.settled()).isZero();
        JsonNode today = json(fetch(owner, occurrenceOf(owner, auto, "2026-03-10")));
        assertThat(text(today, "status")).isEqualTo("AUTO_SETTLED");
        assertThat(isNull(today, "amount"))
                .as("an unknown amount stays unknown")
                .isTrue();
        assertThat(text(today.path("settledMethod"), "name")).isEqualTo("Auto card");
        var zone = bean(ProfileService.class).effectiveZone(owner.id());
        assertThat(Instant.parse(text(today, "paidAt")))
                .isEqualTo(LocalDate.of(2026, 3, 10).atStartOfDay(zone).toInstant());
        assertThat(text(json(fetch(owner, tomorrow)), "status")).isEqualTo("EXPECTED");
        assertThat(text(json(fetch(owner, occurrenceOf(owner, manual, "2026-03-10"))), "status"))
                .isEqualTo("EXPECTED");
        assertThat(text(json(fetch(owner, occurrenceOf(owner, waiting, "2026-03-01"))), "status"))
                .isEqualTo("AWAITING_INVOICE");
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
        assertThat(reopened.path("amount").decimalValue()).isEqualByComparingTo("89");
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
        perform(post(OCCURRENCES_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body("title", "Once", "tagIds", List.of(shared, alone)))));
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);

        // when
        counting.reset();
        JsonNode tags = json(perform(get(TAGS_PATH).with(login(owner))));
        int queries = counting.selectCount();
        tag(owner, "Another");
        counting.reset();
        perform(get(TAGS_PATH).with(login(owner)));

        // then
        Map<String, Integer> usage = new LinkedHashMap<>();
        tags.path("items")
                .forEach(item ->
                        usage.put(text(item, "name"), item.path("usageCount").asInt()));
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
        results.add(correct(other, id, body("amount", 1, "currency", "PLN")));
        results.add(remove(other, oneOff));
        results.add(perform(post(SERVICES_PATH + "/{id}/occurrences", serviceId)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body("title", "Extra")))));
        MvcResult foreignTagResult = perform(post(OCCURRENCES_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body("title", "Tagged", "tagIds", List.of(foreignTag)))));

        // then
        for (MvcResult result : results) {
            assertThat(statusOf(result)).isEqualTo(NOT_FOUND);
        }
        assertThat(statusOf(foreignTagResult)).isEqualTo(NOT_FOUND);
        assertThat(text(json(fetch(owner, id)), "status")).isEqualTo("EXPECTED");
        assertThat(statusOf(fetch(owner, oneOff))).isEqualTo(200);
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
        MvcResult result = perform(post(SERVICES_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body)));
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(201);
        return text(json(result), "id");
    }

    private MvcResult history(Person owner, String serviceId) throws Exception {
        return perform(get(SERVICES_PATH + "/{id}/occurrences", serviceId)
                .param("size", "50")
                .with(login(owner)));
    }

    /** The id of the occurrence of the period; the history read generates the periods that have come. */
    private String occurrenceOf(Person owner, String serviceId, String period) throws Exception {
        for (JsonNode item : json(history(owner, serviceId)).path("items")) {
            if (period.equals(text(item, "expectedDate"))) {
                return text(item, "id");
            }
        }
        throw new AssertionError("no occurrence of " + period);
    }

    private String oneOff(Person owner, String title) throws Exception {
        MvcResult result = perform(post(OCCURRENCES_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body("title", title, "dueDate", "2026-03-20"))));
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(201);
        return text(json(result), "id");
    }

    private MvcResult fetch(Person owner, String id) throws Exception {
        return perform(get(OCCURRENCE_PATH, id).with(login(owner)));
    }

    private MvcResult settle(Person owner, String id, Map<String, Object> body) throws Exception {
        return perform(post(OCCURRENCE_PATH + "/settle", id)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body)));
    }

    private MvcResult reopen(Person owner, String id) throws Exception {
        return perform(post(OCCURRENCE_PATH + "/reopen", id).with(login(owner)).with(csrf()));
    }

    private MvcResult correct(Person owner, String id, Map<String, Object> body) throws Exception {
        return perform(put(OCCURRENCE_PATH, id)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body)));
    }

    private MvcResult remove(Person owner, String id) throws Exception {
        return perform(delete(OCCURRENCE_PATH, id).with(login(owner)).with(csrf()));
    }

    private MvcResult getMethod(Person owner, UUID id) throws Exception {
        return perform(get(METHODS_PATH + "/{id}", id).with(login(owner)));
    }

    private MvcResult createMethod(Person owner, Map<String, Object> body) throws Exception {
        return perform(post(METHODS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body)));
    }

    private MvcResult updateMethod(Person owner, String id, Map<String, Object> body) throws Exception {
        return perform(put(METHODS_PATH + "/{id}", id)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body)));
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
        return Boolean.TRUE.equals(jdbc().sql("select retired_by_use from payment_method where id = ?")
                .param(method)
                .query(Boolean.class)
                .single());
    }

    private static String codeOf(MvcResult result) throws Exception {
        return text(json(result), "code").toUpperCase(Locale.ROOT);
    }

    private static String pointerOf(MvcResult result) throws Exception {
        return text(json(result).path("errors").path(0), "pointer");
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
