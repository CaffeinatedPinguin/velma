package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.tags.TagDraft;
import dev.velma.tags.TagService;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.math.BigDecimal;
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
        assertThat(textAt(march, "today")).isEqualTo("2026-03-10");
        assertThat(intAt(march, "progress", "settled")).isEqualTo(2);
        assertThat(intAt(march, "progress", "total")).isEqualTo(4);
        List<String> carried = new ArrayList<>();
        for (JsonNode row : march.path("rows")) {
            if (flagAt(row, "carried")) {
                String label = textAt(row, "title") + ":" + textAt(row, "month");
                carried.add(label);
            }
        }

        assertThat(carried).containsExactlyInAnyOrder("Rent:2026-01", "Rent:2026-02", "Water:2026-01", "Water:2026-02");
        assertThat(march.path("rows")).hasSize(8);
        JsonNode pln = currency(march.path("currencies"), "PLN");
        assertThat(decimalAt(pln, "remaining", "known")).isEqualByComparingTo("100");
        assertThat(flagAt(pln, "overdue", "hasData")).isFalse();
        assertThat(decimalAt(pln, "carriedOverdue", "known")).isEqualByComparingTo("200");
        assertThat(intAt(pln, "awaitingInvoice", "unknownCount")).isEqualTo(0);
        JsonNode noCurrency = currency(march.path("currencies"), null);
        assertThat(intAt(noCurrency, "awaitingInvoice", "unknownCount")).isEqualTo(1);
        assertThat(intAt(noCurrency, "carriedAwaitingInvoice", "unknownCount")).isEqualTo(2);
        assertThat(flagAt(noCurrency, "awaitingInvoice", "incomplete")).isTrue();
        assertThat(textAt(march, "averageMonthlyCost", 0, "currency")).isEqualTo("EUR");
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
            assertThat(intAt(owed, "overdueCount")).isEqualTo(2);
            assertThat(intAt(owed, "queueCount")).isEqualTo(3);
            assertThat(intAt(owed, "awaitingCount")).isEqualTo(3);
            JsonNode pln = currency(owed.path("currencies"), "PLN");
            assertThat(decimalAt(pln, "toPay", "known")).isEqualByComparingTo("300");
        }

        List<String> queue = new ArrayList<>();
        for (JsonNode row : march.path("rows")) {
            if (flagAt(row, "payNow")) {
                queue.add(textAt(row, "dueDate"));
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
        assertThat(intAt(april, "progress", "total")).isZero();
        JsonNode projections = april.path("projections");
        assertThat(projections).hasSize(4);
        for (JsonNode projection : projections) {
            assertThat(projection.has("id")).isFalse();
            assertThat(textAt(projection, "period")).isEqualTo("2026-04-10");
        }

        JsonNode picked1 = currency(april.path("currencies"), "PLN");
        assertThat(flagAt(picked1, "remaining", "hasData")).isFalse();
        JsonNode water = projections.path(0);
        assertThat(projections.toString()).contains("\"dueDate\":\"2026-04-10\"");
        assertThat(textAt(water, "service", "title")).isNotEmpty();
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
        assertThat(textAt(april, "projections", 0, "service", "title")).isEqualTo("Moved");
        List<String> inMay = new ArrayList<>();
        may.path("rows").forEach(row -> {
            if (!flagAt(row, "carried")) {
                inMay.add(textAt(row, "title"));
            }
        });

        assertThat(inMay).containsExactly("Moved");
        for (JsonNode projection : may.path("projections")) {
            assertThat(textAt(projection, "period")).isNotEqualTo("2026-03-10");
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
        String unknownMethod = UUID.randomUUID().toString();
        JsonNode foreignMethod = dashboard(owner, "month", "2026-03", "methodId", unknownMethod);

        // then
        assertThat(titles(home)).containsOnly("Rent");
        assertThat(titles(auto)).containsOnly("Netflix", "Gym");
        assertThat(titles(manual)).doesNotContain("Netflix");
        assertThat(foreign.path("rows")).isEmpty();
        assertThat(intAt(foreign, "owed", "queueCount")).isZero();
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
        assertThat(textAt(months, 0, "month")).isEqualTo("2026-02");
        assertThat(textAt(months, 2, "month")).isEqualTo("2025-12");
        JsonNode february = currency(at(months, 0, "currencies"), "PLN").path("settled");
        JsonNode january = currency(at(months, 1, "currencies"), "PLN").path("settled");
        JsonNode december = currency(at(months, 2, "currencies"), "PLN").path("settled");
        assertThat(decimalAt(february, "known")).isEqualByComparingTo("120");
        assertThat(flagAt(january, "hasData")).isTrue();
        assertThat(decimalAt(january, "known")).isEqualByComparingTo("0");
        assertThat(flagAt(december, "hasData")).isFalse();
        JsonNode unknown = currency(at(months, 0, "currencies"), null).path("settled");
        assertThat(intAt(unknown, "unknownCount")).isEqualTo(1);
        assertThat(flagAt(unknown, "incomplete")).isTrue();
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
        assertThat(textAt(statistics, "from")).isEqualTo("2025-10");
        assertThat(statistics.path("months")).hasSize(6);
        JsonNode pln = currency(statistics.path("tables"), "PLN");
        JsonNode monthTotal = at(pln, "monthTotals", 4);
        JsonNode februaryPln = currency(february.path("currencies"), "PLN");
        BigDecimal februarySettled = decimalAt(februaryPln, "settled", "known");
        assertThat(decimalAt(monthTotal, "known")).isEqualByComparingTo(februarySettled);
        assertThat(decimalAt(pln, "grandTotal", "known")).isEqualByComparingTo("120");
        assertThat(decimalAt(pln, "averagePerMonth")).isEqualByComparingTo("20");
        JsonNode eur = currency(statistics.path("tables"), "EUR");
        assertThat(textAt(eur, "rows", 0, "service", "title")).isEqualTo("Netflix");
        assertThat(flagAt(eur, "rows", 0, "ended")).isFalse();
        JsonNode shifted = json(read(owner, STATISTICS + "?from=2026-03"));
        assertThat(shifted.path("tables")).hasSize(2);
        JsonNode earlier = json(read(owner, STATISTICS + "?from=2025-01"));
        assertThat(earlier.path("tables")).isEmpty();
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
    void aRowCarriesTheReminderDayOfAnOpenPayment() throws Exception {
        // given
        Person owner = person("dash-" + UUID.randomUUID());
        Map<String, Object> payment = body("title", "Repair", "amount", 25, "currency", "PLN");
        MvcResult created = postJson(owner, "/api/v1/payments/occurrences", payment);
        String id = json(created).path("id").asString();
        JsonNode before = dashboard(owner, "month", "2026-03");

        // when
        var request = put("/api/v1/payments/occurrences/" + id + "/reminder")
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"date\":\"2026-03-12\"}");

        MvcResult reminded = perform(request);

        // then
        assertThat(statusOf(reminded)).as(bodyOf(reminded)).isEqualTo(200);
        JsonNode rowBefore = before.path("rows").path(0);
        assertThat(nullAt(rowBefore, "reminderDate")).isTrue();
        JsonNode after = dashboard(owner, "month", "2026-03");
        JsonNode rowAfter = after.path("rows").path(0);
        assertThat(textAt(rowAfter, "reminderDate")).isEqualTo("2026-03-12");
    }

    @Test
    void anOpenPaymentWithoutADateIsListedOnceInTodaysMonthAndCountedAsWaiting() throws Exception {
        // given
        Person owner = fixture();
        UUID tag = bean(TagService.class)
                .create(owner.id(), new TagDraft("Loose", null))
                .id();

        Map<String, Object> loose = body("title", "Loose", "amount", 25, "currency", "PLN", "tagIds", List.of(tag));
        MvcResult created = postJson(owner, "/api/v1/payments/occurrences", loose);
        assertThat(statusOf(created)).as(bodyOf(created)).isEqualTo(201);

        // when
        JsonNode march = dashboard(owner, "month", "2026-03");
        JsonNode february = dashboard(owner, "month", "2026-02");
        JsonNode tagged = dashboard(owner, "month", "2026-03", "tagId", tag.toString());
        JsonNode other = dashboard(owner, "month", "2026-03", "tagId", tagOf(owner, "Home"));

        // then
        JsonNode rows = march.path("rows");
        JsonNode last = rows.path(rows.size() - 1);
        assertThat(textAt(last, "title")).isEqualTo("Loose");
        assertThat(flagAt(last, "undated")).isTrue();
        assertThat(nullAt(last, "month")).isTrue();
        assertThat(textAt(last, "bucket")).isEqualTo("AWAITING_INVOICE");
        assertThat(flagAt(last, "carried")).isFalse();
        assertThat(flagAt(last, "payNow")).isFalse();
        assertThat(nullAt(last, "dueInDays")).isTrue();
        assertThat(intAt(march, "progress", "total")).isEqualTo(4);
        assertThat(intAt(march, "owed", "awaitingCount")).isEqualTo(4);
        assertThat(intAt(march, "owed", "queueCount")).isEqualTo(3);
        JsonNode picked2 = currency(at(march, "owed", "currencies"), "PLN");
        assertThat(decimalAt(picked2, "awaitingInvoice", "known")).isEqualByComparingTo("25");
        JsonNode picked3 = currency(march.path("currencies"), "PLN");
        assertThat(flagAt(picked3, "awaitingInvoice", "hasData")).isFalse();
        assertThat(titles(february)).doesNotContain("Loose");
        assertThat(intAt(february, "owed", "awaitingCount")).isEqualTo(4);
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
        var garbageRequest = get(DASHBOARD).param("month", "2026-13").with(login(owner));
        var farRequest = get(DASHBOARD).param("month", "9999-01").with(login(owner));
        MvcResult garbage = perform(garbageRequest);
        MvcResult far = perform(farRequest);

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

        MvcResult result = postJson(owner, SERVICES, body);
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(201);

        return json(result).path("id").asString();
    }

    private void settle(Person owner, String id, Object amount) throws Exception {
        Map<String, Object> payload = body("status", "PAID_MANUAL", "amount", amount, "currency", "PLN");
        MvcResult result = postJson(owner, "/api/v1/payments/occurrences/" + id + "/settle", payload);
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(200);
    }

    private JsonNode dashboard(Person owner, String... params) throws Exception {
        var request = get(DASHBOARD).with(login(owner));
        for (int index = 0; index < params.length; index += 2) {
            request = request.param(params[index], params[index + 1]);
        }

        MvcResult result = perform(request);
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(200);

        return json(result);
    }

    private MvcResult read(Person owner, String path) throws Exception {
        var request = get(path).with(login(owner));
        return perform(request);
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

    private void correct(Person owner, String id, Map<String, Object> body) throws Exception {
        String json = MAPPER.writeValueAsString(body);
        var request = put("/api/v1/payments/occurrences/" + id)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json);

        MvcResult result = perform(request);
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(200);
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
            if (period.equals(textAt(item, "expectedDate"))) {
                return textAt(item, "id");
            }
        }

        throw new AssertionError("no occurrence of " + period);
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

    private static BigDecimal decimalAt(JsonNode root, Object... path) {
        return at(root, path).decimalValue();
    }

    private static boolean nullAt(JsonNode root, Object... path) {
        return at(root, path).isNull();
    }

    private static List<String> titles(JsonNode view) {
        List<String> titles = new ArrayList<>();
        view.path("rows").forEach(row -> titles.add(textAt(row, "title")));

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
