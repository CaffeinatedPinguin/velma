package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class PaymentMethodApiIntegrationTest extends SecurityIntegrationTest {

    private static final String METHODS_PATH = "/api/v1/payment-methods";

    private static final String METHOD_PATH = METHODS_PATH + "/{id}";

    private static final int MANY_METHODS = 8;

    private static final int BAD_REQUEST = 400;

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @Test
    void createsACardWithOnlyItsLastFourAndTheLastValidDayOfItsExpiry() throws Exception {
        // given
        Person owner = owner();
        Map<String, Object> body = card("Main card", "expiryMonth", 2, "expiryYear", 2028);

        // when
        MvcResult result = create(owner, body);

        // then
        JsonNode response = json(result);
        String id = text(response, "id");
        assertThat(statusOf(result)).isEqualTo(201);
        assertThat(headerOf(result, HttpHeaders.LOCATION)).isEqualTo(METHODS_PATH + "/" + id);
        assertThat(text(response, "type")).isEqualTo("CARD");
        assertThat(text(response, "lastFour")).isEqualTo("4242");
        assertThat(text(response, "expiresOn")).isEqualTo("2028-02-29");
        assertThat(flag(response, "retired")).isFalse();
        assertThat(flag(response, "singleUse")).isFalse();
        assertThat(text(response, "expiryReminderMode")).isEqualTo("INHERIT");
        assertThat(isNull(response, "expiryReminderDays")).isTrue();
    }

    @Test
    void createsEveryOtherKindWithItsOwnFieldAndNoCardReminder() throws Exception {
        // given
        Person owner = owner();
        Map<String, Object> bank = body("BANK_ACCOUNT", "Account", "bankName", "  Example Bank ");
        Map<String, Object> paypal = body("PAYPAL", "PayPal", "paypalEmail", "client@example.com");
        Map<String, Object> cash = body("CASH", "Cash");
        Map<String, Object> other = body("OTHER", "Voucher");

        // when
        JsonNode bankResponse = json(create(owner, bank));
        JsonNode paypalResponse = json(create(owner, paypal));
        JsonNode cashResponse = json(create(owner, cash));
        JsonNode otherResponse = json(create(owner, other));

        // then
        assertThat(text(bankResponse, "bankName")).isEqualTo("Example Bank");
        assertThat(text(paypalResponse, "paypalEmail")).isEqualTo("client@example.com");
        assertThat(text(cashResponse, "type")).isEqualTo("CASH");
        assertThat(text(otherResponse, "type")).isEqualTo("OTHER");
        assertThat(isNull(cashResponse, "expiryReminderMode")).isTrue();
        assertThat(isNull(cashResponse, "expiresOn")).isTrue();
    }

    @Test
    void trimsTheNameAndRejectsAnEmptyAndAnOversizedOne() throws Exception {
        // given
        Person owner = owner();
        String tooLong = "a".repeat(PaymentLimits.NAME_MAX_LENGTH + 1);
        Map<String, Object> padded = body("CASH", "  Wallet  ");

        // when
        JsonNode trimmed = json(create(owner, padded));
        List<MvcResult> rejected = new ArrayList<>();
        for (String name : List.of("", "   ", tooLong)) {
            Map<String, Object> invalid = body("CASH", name);
            rejected.add(create(owner, invalid));
        }

        // then
        assertThat(text(trimmed, "name")).isEqualTo("Wallet");
        for (MvcResult result : rejected) {
            JsonNode response = json(result);
            assertThat(statusOf(result)).isEqualTo(BAD_REQUEST);
            assertThat(firstPointer(response)).isEqualTo("/name");
            assertThat(text(response, "code")).isEqualTo(PaymentError.PAYMENT_METHOD_NAME_INVALID.getCode());
        }
    }

    @Test
    void rejectsALastFourThatIsNotExactlyFourDigits() throws Exception {
        // given
        Person owner = owner();

        // when
        List<MvcResult> results = new ArrayList<>();
        for (String lastFour : List.of("12a4", "123", "12345", " 123", "١٢٣٤")) {
            Map<String, Object> invalid = card("Card", "lastFour", lastFour);
            results.add(create(owner, invalid));
        }

        // then
        for (MvcResult result : results) {
            JsonNode response = json(result);
            assertThat(statusOf(result)).isEqualTo(BAD_REQUEST);
            assertThat(firstPointer(response)).isEqualTo("/lastFour");
        }
    }

    @Test
    void rejectsAFieldThatDoesNotBelongToTheKind() throws Exception {
        // given
        Person owner = owner();
        Map<String, Map<String, Object>> cases = new LinkedHashMap<>();
        cases.put("/lastFour", body("CASH", "Cash", "lastFour", "4242"));
        cases.put("/expiryMonth", body("PAYPAL", "PayPal", "expiryMonth", 1, "expiryYear", 2030));
        cases.put("/bankName", card("Card", "bankName", "Example Bank"));
        cases.put("/paypalEmail", body("BANK_ACCOUNT", "Account", "paypalEmail", "client@example.com"));
        cases.put("/singleUse", body("OTHER", "Other", "singleUse", true));
        cases.put("/expiryReminderMode", body("CASH", "Cash", "expiryReminderMode", "OFF"));

        // when
        Map<String, MvcResult> results = new LinkedHashMap<>();
        for (Map.Entry<String, Map<String, Object>> entry : cases.entrySet()) {
            String pointer = entry.getKey();
            Map<String, Object> request = entry.getValue();
            results.put(pointer, create(owner, request));
        }

        // then
        for (Map.Entry<String, MvcResult> entry : results.entrySet()) {
            String pointer = entry.getKey();
            MvcResult result = entry.getValue();
            JsonNode response = json(result);
            assertThat(statusOf(result)).as(pointer).isEqualTo(BAD_REQUEST);
            assertThat(firstPointer(response)).as(pointer).isEqualTo(pointer);
            assertThat(text(response, "code"))
                    .as(pointer)
                    .isEqualTo(PaymentError.PAYMENT_METHOD_FIELD_NOT_ALLOWED.getCode());
        }
    }

    @Test
    void rejectsAMalformedPayPalEmailAndAHalfOfAnExpiry() throws Exception {
        // given
        Person owner = owner();
        Map<String, Object> badEmail = body("PAYPAL", "PayPal", "paypalEmail", "not-an-email");
        Map<String, Object> monthOnly = body("CARD", "Card", "expiryMonth", 5);
        Map<String, Object> yearOnly = body("CARD", "Card", "expiryYear", 2030);
        Map<String, Object> monthOutOfRange = card("Card", "expiryMonth", 13);

        // when
        MvcResult email = create(owner, badEmail);
        MvcResult month = create(owner, monthOnly);
        MvcResult year = create(owner, yearOnly);
        MvcResult range = create(owner, monthOutOfRange);

        // then
        JsonNode emailResponse = json(email);
        JsonNode monthResponse = json(month);
        JsonNode yearResponse = json(year);
        JsonNode rangeResponse = json(range);
        assertThat(statusOf(email)).isEqualTo(BAD_REQUEST);
        assertThat(firstPointer(emailResponse)).isEqualTo("/paypalEmail");
        assertThat(statusOf(month)).isEqualTo(BAD_REQUEST);
        assertThat(text(monthResponse, "code")).isEqualTo(PaymentError.PAYMENT_METHOD_EXPIRY_INCOMPLETE.getCode());
        assertThat(firstPointer(monthResponse)).isEqualTo("/expiryYear");
        assertThat(firstPointer(yearResponse)).isEqualTo("/expiryMonth");
        assertThat(statusOf(range)).isEqualTo(BAD_REQUEST);
        assertThat(firstPointer(rangeResponse)).isEqualTo("/expiryMonth");
    }

    @Test
    void rejectsAFieldThatCouldCarryAFullCardNumberOrASecurityCode() throws Exception {
        // given
        Person owner = owner();
        Map<String, Object> number = card("Card", "cardNumber", "4242424242424242");
        Map<String, Object> code = card("Card", "cvv", "123");

        // when
        MvcResult withNumber = create(owner, number);
        MvcResult withCode = create(owner, code);

        // then
        JsonNode numberResponse = json(withNumber);
        JsonNode codeResponse = json(withCode);
        assertThat(statusOf(withNumber)).isEqualTo(BAD_REQUEST);
        assertThat(text(numberResponse, "code")).isEqualTo("unknown_field");
        assertThat(statusOf(withCode)).isEqualTo(BAD_REQUEST);
        assertThat(text(codeResponse, "code")).isEqualTo("unknown_field");
    }

    @Test
    void acceptsTheCardExpiryReminderOverridesAndRejectsTheInconsistentOnes() throws Exception {
        // given
        Person owner = owner();
        Map<String, Object> zeroDays = card("Card", "expiryReminderMode", "CUSTOM", "expiryReminderDays", 0);
        Map<String, Object> maxDays =
                card("Card", "expiryReminderMode", "CUSTOM", "expiryReminderDays", PaymentLimits.REMINDER_DAYS_MAX);

        Map<String, Object> off = card("Card", "expiryReminderMode", "OFF");
        Map<String, Map<String, Object>> invalid = new LinkedHashMap<>();
        invalid.put("custom over the range", card("Card", "expiryReminderMode", "CUSTOM", "expiryReminderDays", 366));
        invalid.put("custom below the range", card("Card", "expiryReminderMode", "CUSTOM", "expiryReminderDays", -1));
        invalid.put("custom without days", card("Card", "expiryReminderMode", "CUSTOM"));
        invalid.put("off with days", card("Card", "expiryReminderMode", "OFF", "expiryReminderDays", 5));
        invalid.put("inherit with days", card("Card", "expiryReminderMode", "INHERIT", "expiryReminderDays", 5));
        invalid.put("days without a mode", card("Card", "expiryReminderDays", 5));

        // when
        JsonNode custom = json(create(owner, zeroDays));
        JsonNode max = json(create(owner, maxDays));
        JsonNode switchedOff = json(create(owner, off));
        Map<String, MvcResult> rejected = new LinkedHashMap<>();
        for (Map.Entry<String, Map<String, Object>> entry : invalid.entrySet()) {
            String name = entry.getKey();
            Map<String, Object> request = entry.getValue();
            rejected.put(name, create(owner, request));
        }

        // then
        assertThat(text(custom, "expiryReminderMode")).isEqualTo("CUSTOM");
        assertThat(number(custom, "expiryReminderDays")).isZero();
        assertThat(number(max, "expiryReminderDays")).isEqualTo(PaymentLimits.REMINDER_DAYS_MAX);
        assertThat(text(switchedOff, "expiryReminderMode")).isEqualTo("OFF");
        assertThat(isNull(switchedOff, "expiryReminderDays")).isTrue();
        for (Map.Entry<String, MvcResult> entry : rejected.entrySet()) {
            String name = entry.getKey();
            MvcResult result = entry.getValue();
            assertThat(statusOf(result)).as(name).isEqualTo(BAD_REQUEST);
        }
    }

    @Test
    void aSingleUseCardKeepsTheCardRulesButTakesNoReminderOverride() throws Exception {
        // given
        Person owner = owner();
        Map<String, Object> plain = card("Virtual", "singleUse", true);
        Map<String, Object> switchedOff = card("Virtual", "singleUse", true, "expiryReminderMode", "OFF");
        Map<String, Object> custom =
                card("Virtual", "singleUse", true, "expiryReminderMode", "CUSTOM", "expiryReminderDays", 7);

        // when
        JsonNode created = json(create(owner, plain));
        MvcResult off = create(owner, switchedOff);
        MvcResult own = create(owner, custom);

        // then
        JsonNode offResponse = json(off);
        assertThat(flag(created, "singleUse")).isTrue();
        assertThat(text(created, "expiryReminderMode")).isEqualTo("INHERIT");
        assertThat(statusOf(off)).isEqualTo(BAD_REQUEST);
        assertThat(firstPointer(offResponse)).isEqualTo("/expiryReminderMode");
        assertThat(statusOf(own)).isEqualTo(BAD_REQUEST);
    }

    @Test
    void updateReplacesTheMethodAndMayClearTheCardDigitsOfAnUnusedOne() throws Exception {
        // given
        Person owner = owner();
        Map<String, Object> request = card("Main card");
        String id = createdId(owner, request);
        Map<String, Object> replacement = body("CARD", "Renamed");

        // when
        MvcResult result = replace(owner, id, replacement);

        // then
        JsonNode response = json(result);
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(text(response, "id")).isEqualTo(id);
        assertThat(text(response, "name")).isEqualTo("Renamed");
        assertThat(isNull(response, "lastFour")).isTrue();
        assertThat(isNull(response, "expiresOn")).isTrue();
    }

    @Test
    void updateValidatesTheSameRulesAsCreate() throws Exception {
        // given
        Person owner = owner();
        Map<String, Object> request = card("Main card");
        String id = createdId(owner, request);
        Map<String, Object> invalid = body("CASH", "Cash", "lastFour", "4242");

        // when
        MvcResult result = replace(owner, id, invalid);

        // then
        JsonNode response = json(result);
        assertThat(statusOf(result)).isEqualTo(BAD_REQUEST);
        assertThat(firstPointer(response)).isEqualTo("/lastFour");
    }

    @Test
    void listsOnlyOwnActiveMethodsByDefaultAndTheRetiredOnesOnRequest() throws Exception {
        // given
        Person owner = owner();
        Person other = owner();
        create(owner, body("CASH", "zebra"));
        create(owner, body("CASH", "Apple"));
        create(other, body("CASH", "Foreign"));
        insertRetired(owner, "Old bank");

        // when
        JsonNode active = json(list(owner, "false"));
        JsonNode retired = json(list(owner, "true"));

        // then
        JsonNode firstRetired = retired.path("items").get(0);
        assertThat(names(active)).containsExactly("Apple", "zebra");
        assertThat(names(retired)).containsExactly("Old bank");
        assertThat(flag(firstRetired, "retired")).isTrue();
        assertThat(number(active, "totalElements")).isEqualTo(2);
    }

    @Test
    void listingRunsTheSameNumberOfQueriesForOneAndManyMethods() throws Exception {
        // given
        Person owner = owner();
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);
        create(owner, card("one"));
        counting.reset();
        list(owner, "false");
        int oneMethod = counting.selectCount();
        for (int index = 0; index < MANY_METHODS; index++) {
            create(owner, card("card-" + index));
        }

        counting.reset();

        // when
        list(owner, "false");
        int manyMethods = counting.selectCount();

        // then
        assertThat(manyMethods).isEqualTo(oneMethod).isGreaterThan(0);
    }

    @Test
    void deletingAnUnusedMethodRemovesItAndThenAnswersNotFound() throws Exception {
        // given
        Person owner = owner();
        Map<String, Object> request = body("CASH", "Cash");
        String id = createdId(owner, request);

        // when
        MvcResult deleted = remove(owner, id);
        MvcResult read = read(owner, id);
        MvcResult again = remove(owner, id);

        // then
        assertThat(statusOf(deleted)).isEqualTo(204);
        assertThat(statusOf(read)).isEqualTo(404);
        assertThat(statusOf(again)).isEqualTo(404);
        assertThat(rowCount(id)).isZero();
    }

    @Test
    void anotherPersonsMethodIsNotFoundForReadUpdateAndDelete() throws Exception {
        // given
        Person owner = owner();
        Person other = owner();
        Map<String, Object> request = card("Main card");
        String id = createdId(owner, request);
        Map<String, Object> takeover = card("Taken over");

        // when
        MvcResult read = read(other, id);
        MvcResult update = replace(other, id, takeover);
        MvcResult deletion = remove(other, id);
        JsonNode untouched = json(read(owner, id));

        // then
        JsonNode notFound = json(read);
        assertThat(statusOf(read)).isEqualTo(404);
        assertThat(statusOf(update)).isEqualTo(404);
        assertThat(statusOf(deletion)).isEqualTo(404);
        assertThat(text(notFound, "code")).isEqualTo(PaymentError.PAYMENT_METHOD_NOT_FOUND.getCode());
        assertThat(text(untouched, "name")).isEqualTo("Main card");
    }

    private Person owner() {
        return person("payments-" + UUID.randomUUID());
    }

    /** A request body from the kind, the name and pairs of extra field names and values. */
    private static Map<String, Object> body(String type, String name, Object... fields) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", type);
        body.put("name", name);
        for (int index = 0; index < fields.length; index += 2) {
            body.put((String) fields[index], fields[index + 1]);
        }

        return body;
    }

    /** A valid card body; the extra pairs add fields or replace the defaults. */
    private static Map<String, Object> card(String name, Object... fields) {
        Map<String, Object> body = body("CARD", name, "lastFour", "4242", "expiryMonth", 12, "expiryYear", 2035);
        for (int index = 0; index < fields.length; index += 2) {
            body.put((String) fields[index], fields[index + 1]);
        }

        return body;
    }

    private MvcResult create(Person owner, Map<String, Object> body) throws Exception {
        MockHttpServletRequestBuilder request = post(METHODS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(write(body));

        return perform(request);
    }

    private MvcResult replace(Person owner, String id, Map<String, Object> body) throws Exception {
        MockHttpServletRequestBuilder request = put(METHOD_PATH, id)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(write(body));

        return perform(request);
    }

    private MvcResult read(Person owner, String id) throws Exception {
        MockHttpServletRequestBuilder request = get(METHOD_PATH, id).with(login(owner));
        return perform(request);
    }

    private MvcResult remove(Person owner, String id) throws Exception {
        MockHttpServletRequestBuilder request =
                delete(METHOD_PATH, id).with(login(owner)).with(csrf());

        return perform(request);
    }

    private MvcResult list(Person owner, String retired) throws Exception {
        MockHttpServletRequestBuilder request =
                get(METHODS_PATH).param("retired", retired).with(login(owner));

        return perform(request);
    }

    private void insertRetired(Person owner, String name) {
        UUID ownerId = owner.id().value();
        jdbc().sql("""
                insert into payment_method (id, person_id, type, name, retired, single_use, created_at, updated_at)
                values (?, ?, 'BANK_ACCOUNT', ?, true, false, now(), now())
                """).param(UUID.randomUUID()).param(ownerId).param(name).update();
    }

    private long rowCount(String id) {
        UUID methodId = UUID.fromString(id);
        return jdbc().sql("select count(*) from payment_method where id = ?")
                .param(methodId)
                .query(Long.class)
                .single();
    }

    private static List<String> names(JsonNode page) {
        List<String> names = new ArrayList<>();
        page.path("items").forEach(item -> names.add(text(item, "name")));

        return names;
    }

    private String createdId(Person owner, Map<String, Object> body) throws Exception {
        MvcResult result = create(owner, body);
        JsonNode response = json(result);

        return text(response, "id");
    }

    private static String firstPointer(JsonNode response) {
        JsonNode error = response.path("errors").path(0);
        return text(error, "pointer");
    }

    private static String text(JsonNode node, String field) {
        return node.path(field).asString();
    }

    private static boolean flag(JsonNode node, String field) {
        return node.path(field).asBoolean();
    }

    private static int number(JsonNode node, String field) {
        return node.path(field).asInt();
    }

    private static boolean isNull(JsonNode node, String field) {
        return node.path(field).isNull();
    }

    private static JsonNode json(MvcResult result) throws Exception {
        String content = bodyOf(result);
        return MAPPER.readTree(content);
    }

    private static String write(Map<String, Object> body) {
        return MAPPER.writeValueAsString(body);
    }
}
