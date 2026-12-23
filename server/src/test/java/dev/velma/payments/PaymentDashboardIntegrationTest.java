package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.identity.Person;
import dev.velma.tags.TagDraft;
import dev.velma.tags.TagService;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** The month view and the statistics on PostgreSQL; today is 10 March 2026. */
class PaymentDashboardIntegrationTest extends SecurityIntegrationTest {

    private static final String DASHBOARD = "/api/v1/payments/dashboard";

    private static final String STATISTICS = "/api/v1/payments/statistics";

    private static final String SERVICES = "/api/v1/payments/services";

    private static final JsonMapper MAPPER = JsonMapper.builder().build();

    private static final int MANY = 50;

    @BeforeEach
    void pinTheClock() {
        bean(TestClock.class).pinAt(Instant.parse("2026-03-10T12:00:00Z"));
    }

    @AfterEach
    void releaseTheClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void theMonthCarriesTheOpenDebtsOfEarlierMonthsOnceOutsideItsSums() throws Exception {
        // given
        Person owner = fixture();

        // when
        JsonNode march = dashboard(owner, "month", "2026-03");

        // then
        assertThat(march.path("today").asString()).isEqualTo("2026-03-10");
        assertThat(march.path("progress").path("settled").asInt()).isEqualTo(2);
        assertThat(march.path("progress").path("total").asInt()).isEqualTo(4);
        List<String> carried = new ArrayList<>();
        for (JsonNode row : march.path("rows")) {
            if (row.path("carried").asBoolean()) {
                carried.add(
                        row.path("title").asString() + ":" + row.path("month").asString());
            }
        }
        assertThat(carried).containsExactlyInAnyOrder("Rent:2026-01", "Rent:2026-02", "Water:2026-01", "Water:2026-02");
        assertThat(march.path("rows")).hasSize(8);
        JsonNode pln = currency(march.path("currencies"), "PLN");
        assertThat(pln.path("remaining").path("known").decimalValue()).isEqualByComparingTo("100");
        assertThat(pln.path("overdue").path("hasData").asBoolean()).isFalse();
        assertThat(pln.path("carriedOverdue").path("known").decimalValue()).isEqualByComparingTo("200");
        assertThat(pln.path("awaitingInvoice").path("unknownCount").asInt()).isEqualTo(0);
        JsonNode noCurrency = currency(march.path("currencies"), null);
        assertThat(noCurrency.path("awaitingInvoice").path("unknownCount").asInt())
                .isEqualTo(1);
        assertThat(noCurrency
                        .path("carriedAwaitingInvoice")
                        .path("unknownCount")
                        .asInt())
                .isEqualTo(2);
        assertThat(noCurrency.path("awaitingInvoice").path("incomplete").asBoolean())
                .isTrue();
        assertThat(march.path("averageMonthlyCost").path(0).path("currency").asString())
                .isEqualTo("EUR");
    }

    @Test
    void whatIsOwedTodayDoesNotDependOnTheSelectedMonth() throws Exception {
        // given
        Person owner = fixture();

        // when
        JsonNode march = dashboard(owner, "month", "2026-03");
        JsonNode january = dashboard(owner, "month", "2026-01");
        JsonNode may = dashboard(owner, "month", "2026-05");

        // then
        for (JsonNode view : List.of(march, january, may)) {
            JsonNode owed = view.path("owed");
            assertThat(owed.path("overdueCount").asInt()).isEqualTo(2);
            assertThat(owed.path("queueCount").asInt()).isEqualTo(3);
            assertThat(owed.path("awaitingCount").asInt()).isEqualTo(3);
            JsonNode pln = currency(owed.path("currencies"), "PLN");
            assertThat(pln.path("toPay").path("known").decimalValue()).isEqualByComparingTo("300");
        }
        List<String> queue = new ArrayList<>();
        for (JsonNode row : march.path("rows")) {
            if (row.path("payNow").asBoolean()) {
                queue.add(row.path("dueDate").asString());
            }
        }
        assertThat(queue).containsExactly("2026-01-10", "2026-02-10", "2026-03-10");
    }

    @Test
    void aFutureMonthShowsMarkedProjectionsWithoutAnIdAndOutsideTheSums() throws Exception {
        // given
        Person owner = fixture();

        // when
        JsonNode april = dashboard(owner, "month", "2026-04");
        JsonNode march = dashboard(owner, "month", "2026-03");

        // then
        assertThat(march.path("projections")).isEmpty();
        assertThat(april.path("progress").path("total").asInt()).isZero();
        JsonNode projections = april.path("projections");
        assertThat(projections).hasSize(4);
        for (JsonNode projection : projections) {
            assertThat(projection.has("id")).isFalse();
            assertThat(projection.path("period").asString()).isEqualTo("2026-04-10");
        }
        assertThat(currency(april.path("currencies"), "PLN")
                        .path("remaining")
                        .path("hasData")
                        .asBoolean())
                .isFalse();
        JsonNode water = projections.path(0);
        assertThat(projections.toString()).contains("\"dueDate\":\"2026-04-10\"");
        assertThat(water.path("service").path("title").asString()).isNotEmpty();
    }

    @Test
    void aProjectionRespectsTheEndDateAndSkipsAPeriodWhoseDueDateMoved() throws Exception {
        // given
        Person owner = person("dash-" + UUID.randomUUID());
        service(owner, "Ends", "defaultAmount", 5, "currency", "PLN", "endDate", "2026-04-09");
        String moved = service(owner, "Moved", "defaultAmount", 7, "currency", "PLN");
        String history = bodyOf(read(owner, SERVICES + "/" + moved + "/occurrences?size=50"));
        String march = idOfPeriod(history, "2026-03-10");
        correct(owner, march, body("dueDate", "2026-05-02", "amount", 7, "currency", "PLN"));

        // when
        JsonNode april = dashboard(owner, "month", "2026-04");
        JsonNode may = dashboard(owner, "month", "2026-05");

        // then
        assertThat(april.path("projections")).hasSize(1);
        assertThat(april.path("projections")
                        .path(0)
                        .path("service")
                        .path("title")
                        .asString())
                .isEqualTo("Moved");
        List<String> inMay = new ArrayList<>();
        may.path("rows").forEach(row -> {
            if (!row.path("carried").asBoolean()) {
                inMay.add(row.path("title").asString());
            }
        });
        assertThat(inMay).containsExactly("Moved");
        for (JsonNode projection : may.path("projections")) {
            assertThat(projection.path("period").asString()).isNotEqualTo("2026-03-10");
        }
    }

    @Test
    void theFiltersNarrowTheRowsAndAForeignIdGivesAnEmptyResult() throws Exception {
        // given
        Person owner = fixture();
        Person other = person("dash-other-" + UUID.randomUUID());
        UUID foreignTag = bean(TagService.class)
                .create(other.id(), new TagDraft("Foreign", null))
                .id();

        // when
        JsonNode home = dashboard(owner, "month", "2026-03", "tagId", tagOf(owner, "Home"));
        JsonNode auto = dashboard(owner, "month", "2026-03", "settleMode", "AUTO");
        JsonNode manual = dashboard(owner, "month", "2026-03", "settleMode", "MANUAL");
        JsonNode foreign = dashboard(owner, "month", "2026-03", "tagId", foreignTag.toString());
        JsonNode foreignMethod = dashboard(
                owner, "month", "2026-03", "methodId", UUID.randomUUID().toString());

        // then
        assertThat(titles(home)).containsOnly("Rent");
        assertThat(titles(auto)).containsOnly("Netflix", "Gym");
        assertThat(titles(manual)).doesNotContain("Netflix");
        assertThat(foreign.path("rows")).isEmpty();
        assertThat(foreign.path("owed").path("queueCount").asInt()).isZero();
        assertThat(foreignMethod.path("rows")).isEmpty();
        assertThat(foreignMethod.path("averageMonthlyCost")).isEmpty();
    }

    @Test
    void theHistoryTellsAZeroFromAnUnknownAmountFromNoData() throws Exception {
        // given
        Person owner = fixture();
        String rent = service(owner, "Rent2", "defaultAmount", 100, "currency", "PLN");
        String history = bodyOf(read(owner, SERVICES + "/" + rent + "/occurrences?size=50"));
        settle(owner, idOfPeriod(history, "2026-02-10"), 120);
        settle(owner, idOfPeriod(history, "2026-01-10"), 0);

        // when
        JsonNode march = dashboard(owner, "month", "2026-03");

        // then
        JsonNode months = march.path("history");
        assertThat(months.path(0).path("month").asString()).isEqualTo("2026-02");
        assertThat(months.path(2).path("month").asString()).isEqualTo("2025-12");
        JsonNode february = currency(months.path(0).path("currencies"), "PLN").path("settled");
        JsonNode january = currency(months.path(1).path("currencies"), "PLN").path("settled");
        JsonNode december = currency(months.path(2).path("currencies"), "PLN").path("settled");
        assertThat(february.path("known").decimalValue()).isEqualByComparingTo("120");
        assertThat(january.path("hasData").asBoolean()).isTrue();
        assertThat(january.path("known").decimalValue()).isEqualByComparingTo("0");
        assertThat(december.path("hasData").asBoolean()).isFalse();
        JsonNode unknown = currency(months.path(0).path("currencies"), null).path("settled");
        assertThat(unknown.path("unknownCount").asInt()).isEqualTo(1);
        assertThat(unknown.path("incomplete").asBoolean()).isTrue();
    }

    @Test
    void theStatisticsAgreeWithTheMonthView() throws Exception {
        // given
        Person owner = fixture();
        String rent = service(owner, "Rent2", "defaultAmount", 100, "currency", "PLN");
        String history = bodyOf(read(owner, SERVICES + "/" + rent + "/occurrences?size=50"));
        settle(owner, idOfPeriod(history, "2026-02-10"), 120);

        // when
        JsonNode statistics = json(read(owner, STATISTICS));
        JsonNode february = dashboard(owner, "month", "2026-02");

        // then
        assertThat(statistics.path("from").asString()).isEqualTo("2025-10");
        assertThat(statistics.path("months")).hasSize(6);
        JsonNode pln = currency(statistics.path("tables"), "PLN");
        JsonNode monthTotal = pln.path("monthTotals").path(4);
        assertThat(monthTotal.path("known").decimalValue())
                .isEqualByComparingTo(currency(february.path("currencies"), "PLN")
                        .path("settled")
                        .path("known")
                        .decimalValue());
        assertThat(pln.path("grandTotal").path("known").decimalValue()).isEqualByComparingTo("120");
        assertThat(pln.path("averagePerMonth").decimalValue()).isEqualByComparingTo("20");
        JsonNode eur = currency(statistics.path("tables"), "EUR");
        assertThat(eur.path("rows").path(0).path("service").path("title").asString())
                .isEqualTo("Netflix");
        assertThat(eur.path("rows").path(0).path("ended").asBoolean()).isFalse();
        JsonNode shifted = json(read(owner, STATISTICS + "?from=2026-03"));
        assertThat(shifted.path("tables")).hasSize(2);
        assertThat(json(read(owner, STATISTICS + "?from=2025-01")).path("tables"))
                .isEmpty();
    }

    @Test
    void twoPeopleNeverSeeEachOthersNumbers() throws Exception {
        // given
        Person owner = fixture();
        Person other = person("dash-other-" + UUID.randomUUID());
        service(other, "Other", "defaultAmount", 999, "currency", "USD");

        // when
        JsonNode mine = dashboard(owner, "month", "2026-03");
        JsonNode theirs = dashboard(other, "month", "2026-03");
        JsonNode theirStatistics = json(read(other, STATISTICS));

        // then
        assertThat(mine.toString()).doesNotContain("USD").doesNotContain("Other");
        assertThat(theirs.toString()).doesNotContain("Rent").doesNotContain("PLN");
        assertThat(theirs.path("rows")).hasSize(3);
        assertThat(theirStatistics.path("tables")).isEmpty();
    }

    @Test
    void anOpenPaymentWithoutADateIsListedOnceInTodaysMonthAndCountedAsWaiting() throws Exception {
        // given
        Person owner = fixture();
        UUID tag = bean(TagService.class)
                .create(owner.id(), new TagDraft("Loose", null))
                .id();
        MvcResult created = mvc(post("/api/v1/payments/occurrences")
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(
                        body("title", "Loose", "amount", 25, "currency", "PLN", "tagIds", List.of(tag)))));
        assertThat(statusOf(created)).as(bodyOf(created)).isEqualTo(201);

        // when
        JsonNode march = dashboard(owner, "month", "2026-03");
        JsonNode february = dashboard(owner, "month", "2026-02");
        JsonNode tagged = dashboard(owner, "month", "2026-03", "tagId", tag.toString());
        JsonNode other = dashboard(owner, "month", "2026-03", "tagId", tagOf(owner, "Home"));

        // then
        JsonNode rows = march.path("rows");
        JsonNode last = rows.path(rows.size() - 1);
        assertThat(last.path("title").asString()).isEqualTo("Loose");
        assertThat(last.path("undated").asBoolean()).isTrue();
        assertThat(last.path("month").isNull()).isTrue();
        assertThat(last.path("bucket").asString()).isEqualTo("AWAITING_INVOICE");
        assertThat(last.path("carried").asBoolean()).isFalse();
        assertThat(last.path("payNow").asBoolean()).isFalse();
        assertThat(last.path("dueInDays").isNull()).isTrue();
        assertThat(march.path("progress").path("total").asInt()).isEqualTo(4);
        assertThat(march.path("owed").path("awaitingCount").asInt()).isEqualTo(4);
        assertThat(march.path("owed").path("queueCount").asInt()).isEqualTo(3);
        assertThat(currency(march.path("owed").path("currencies"), "PLN")
                        .path("awaitingInvoice")
                        .path("known")
                        .decimalValue())
                .isEqualByComparingTo("25");
        assertThat(currency(march.path("currencies"), "PLN")
                        .path("awaitingInvoice")
                        .path("hasData")
                        .asBoolean())
                .isFalse();
        assertThat(titles(february)).doesNotContain("Loose");
        assertThat(february.path("owed").path("awaitingCount").asInt()).isEqualTo(4);
        assertThat(titles(tagged)).containsExactly("Loose");
        assertThat(titles(other)).doesNotContain("Loose");
    }

    @Test
    void theNumberOfQueriesDoesNotGrowWithTheRowsAndTheServices() throws Exception {
        // given
        Person small = person("dash-small-" + UUID.randomUUID());
        Person large = person("dash-large-" + UUID.randomUUID());
        UUID smallTag = bean(TagService.class)
                .create(small.id(), new TagDraft("T", null))
                .id();
        service(small, "One", "defaultAmount", 1, "currency", "PLN", "tagIds", List.of(smallTag));
        UUID tag = bean(TagService.class)
                .create(large.id(), new TagDraft("T", null))
                .id();
        for (int index = 0; index < MANY; index++) {
            service(large, "Service " + index, "defaultAmount", 1, "currency", "PLN", "tagIds", List.of(tag));
        }
        dashboard(small, "month", "2026-04");
        dashboard(large, "month", "2026-04");
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);

        // when
        counting.reset();
        dashboard(small, "month", "2026-04");
        int one = counting.selectCount();
        counting.reset();
        JsonNode view = dashboard(large, "month", "2026-04");
        int many = counting.selectCount();
        counting.reset();
        read(large, STATISTICS);
        int statistics = counting.selectCount();
        counting.reset();
        read(small, STATISTICS);
        int statisticsOne = counting.selectCount();

        // then
        assertThat(view.path("projections")).hasSize(MANY);
        assertThat(many).isEqualTo(one).isGreaterThan(0);
        assertThat(statistics).isEqualTo(statisticsOne);
    }

    @Test
    void anInvalidMonthIsRejected() throws Exception {
        // given
        Person owner = person("dash-" + UUID.randomUUID());

        // when
        MvcResult garbage = perform(get(DASHBOARD).param("month", "2026-13").with(login(owner)));
        MvcResult far = perform(get(DASHBOARD).param("month", "9999-01").with(login(owner)));

        // then
        assertThat(statusOf(garbage)).isEqualTo(400);
        assertThat(statusOf(far)).isEqualTo(400);
    }

    /**
     * Rent (monthly 100 PLN, tag Home), Water (monthly, waits for an invoice), Netflix (auto, 10 EUR) and Gym
     * (auto, no amount, no currency), all from 10 January.
     */
    private Person fixture() throws Exception {
        Person owner = person("dash-" + UUID.randomUUID());
        UUID home = bean(TagService.class)
                .create(owner.id(), new TagDraft("Home", null))
                .id();
        service(owner, "Rent", "defaultAmount", 100, "currency", "PLN", "tagIds", List.of(home));
        service(owner, "Water", "schedule", schedule("UNTIL_INVOICE"));
        service(owner, "Netflix", "defaultAmount", 10, "currency", "EUR", "settleMode", "AUTO");
        service(owner, "Gym", "settleMode", "AUTO");
        return owner;
    }

    private static Map<String, Object> schedule(String variant) {
        return body("anchor", "2026-01-10", "unit", "MONTHS", "interval", 1, "variant", variant);
    }

    private String service(Person owner, String title, Object... fields) throws Exception {
        Map<String, Object> body = body("type", "BILL", "title", title, "schedule", schedule("FIXED_DAY"));
        for (int index = 0; index < fields.length; index += 2) {
            body.put((String) fields[index], fields[index + 1]);
        }
        if (body.get("endDate") == null && !body.containsKey("autoRenew")) {
            body.put("autoRenew", true);
        }
        MvcResult result = mvc(post(SERVICES)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body)));
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(201);
        return json(result).path("id").asString();
    }

    private void settle(Person owner, String id, Object amount) throws Exception {
        MvcResult result = mvc(post("/api/v1/payments/occurrences/" + id + "/settle")
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                        MAPPER.writeValueAsString(body("status", "PAID_MANUAL", "amount", amount, "currency", "PLN"))));
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(200);
    }

    private JsonNode dashboard(Person owner, String... params) throws Exception {
        var request = get(DASHBOARD).with(login(owner));
        for (int index = 0; index < params.length; index += 2) {
            request = request.param(params[index], params[index + 1]);
        }
        MvcResult result = mvc(request);
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(200);
        return json(result);
    }

    private MvcResult read(Person owner, String path) throws Exception {
        return mvc(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(path)
                .with(login(owner)));
    }

    private void correct(Person owner, String id, Map<String, Object> body) throws Exception {
        MvcResult result = mvc(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put(
                        "/api/v1/payments/occurrences/" + id)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(MAPPER.writeValueAsString(body)));
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(200);
    }

    private MvcResult mvc(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request)
            throws Exception {
        return perform(request);
    }

    private String tagOf(Person owner, String name) {
        return bean(TagService.class)
                .search(owner.id(), name, 1)
                .getFirst()
                .id()
                .toString();
    }

    private static String idOfPeriod(String historyJson, String period) throws Exception {
        for (JsonNode item : MAPPER.readTree(historyJson).path("items")) {
            if (period.equals(item.path("expectedDate").asString())) {
                return item.path("id").asString();
            }
        }
        throw new AssertionError("no occurrence of " + period);
    }

    private static List<String> titles(JsonNode view) {
        List<String> titles = new ArrayList<>();
        view.path("rows").forEach(row -> titles.add(row.path("title").asString()));
        return titles;
    }

    private static JsonNode currency(JsonNode list, @Nullable String code) {
        for (JsonNode item : list) {
            JsonNode value = item.path("currency");
            if (code == null ? value.isNull() || value.isMissingNode() : code.equals(value.asString())) {
                return item;
            }
        }
        throw new AssertionError("no currency " + code + " in " + list);
    }

    private static Map<String, Object> body(Object... pairs) {
        Map<String, Object> body = new LinkedHashMap<>();
        for (int index = 0; index < pairs.length; index += 2) {
            body.put((String) pairs[index], pairs[index + 1]);
        }
        return body;
    }

    private static JsonNode json(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }
}
