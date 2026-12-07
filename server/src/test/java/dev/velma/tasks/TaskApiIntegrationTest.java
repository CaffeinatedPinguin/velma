package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.identity.PersonService;
import dev.velma.tags.Tag;
import dev.velma.tags.TagDraft;
import dev.velma.tags.TagError;
import dev.velma.tags.TagService;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import dev.velma.web.PageQuery;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class TaskApiIntegrationTest extends SecurityIntegrationTest {

    private static final String TASKS_PATH = "/api/v1/tasks";

    private static final String TASK_PATH = TASKS_PATH + "/{id}";

    private static final String TASKS_LIST_PATH = "/api/v1/task-lists";

    private static final String TAGS_PATH = "/api/v1/tags";

    private static final long WAIT_SECONDS = 120;

    private static final long LOCK_WAIT_SECONDS = 10;

    private static final long LOCK_POLL_MILLIS = 10;

    private static final int PARALLEL_ROUNDS = 4;

    private static final int PARALLEL_THREADS = 2;

    private static final String WARSAW = "Europe/Warsaw";

    private static final String NEW_YORK = "America/New_York";

    private static final int MANY_TAGS = 12;

    private static final int PAGE_SIZE = 100;

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @AfterEach
    void clearClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void createsATaskInTheInboxWithoutASchedule() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Json fields = new Json();
        fields.put("title", "  Kupić mleko  ");

        // when
        MvcResult result = callPost(owner, fields.text());

        // then
        JsonNode response = bodyJson(result);
        String id = text(response, "id");
        String location = headerOf(result, HttpHeaders.LOCATION);
        assertStatus(result, 201);
        assertText(response, "title", "Kupić mleko");
        assertText(response, "priority", TaskPriority.NONE.name());
        assertNullField(response, "listId");
        assertEmptyArray(response, "tagIds");
        assertNullField(response, "zone");
        assertBoolean(response, "overdue", false);
        assertThat(location).isEqualTo(TASKS_PATH + "/" + id);
    }

    @Test
    void trimsTheTitleAndCountsItInCodePoints() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        String emoji = new String(Character.toChars(0x1F600));
        String atLimit = emoji.repeat(TaskDraft.TITLE_MAX_LENGTH);
        String overLimit = emoji.repeat(TaskDraft.TITLE_MAX_LENGTH + 1);
        String blankBody = new Json().put("title", "   ").text();
        String atLimitBody = new Json().put("title", atLimit).text();
        String overLimitBody = new Json().put("title", overLimit).text();

        // when
        MvcResult blank = callPost(owner, blankBody);
        MvcResult accepted = callPost(owner, atLimitBody);
        MvcResult rejected = callPost(owner, overLimitBody);

        // then
        JsonNode blankBodyJson = bodyJson(blank);
        JsonNode rejectedBody = bodyJson(rejected);
        assertStatus(blank, 400);
        assertText(blankBodyJson, "code", TaskError.TASK_TITLE_INVALID.getCode());
        assertPointer(blankBodyJson, "/title");
        assertStatus(accepted, 201);
        assertStatus(rejected, 400);
        assertPointer(rejectedBody, "/title");
    }

    @Test
    void acceptsADescriptionUpToTheLimitAndRejectsOneCodePointMore() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        String atLimit = "a".repeat(TaskDraft.DESCRIPTION_MAX_LENGTH);
        String overLimit = "a".repeat(TaskDraft.DESCRIPTION_MAX_LENGTH + 1);
        Json acceptedJsonBody = new Json();
        acceptedJsonBody.put("title", "Opis");
        acceptedJsonBody.put("description", atLimit);
        Json rejectedJsonBody = new Json();
        rejectedJsonBody.put("title", "Opis");
        rejectedJsonBody.put("description", overLimit);
        String acceptedBody = acceptedJsonBody.text();
        String rejectedBody = rejectedJsonBody.text();

        // when
        MvcResult accepted = callPost(owner, acceptedBody);
        MvcResult rejected = callPost(owner, rejectedBody);

        // then
        JsonNode acceptedJson = bodyJson(accepted);
        JsonNode rejectedJson = bodyJson(rejected);
        UUID id = UUID.fromString(text(acceptedJson, "id"));
        Integer stored = jdbc().sql("select char_length(description) from task where id = ?")
                .param(id)
                .query(Integer.class)
                .single();
        assertStatus(accepted, 201);
        assertThat(stored).isEqualTo(TaskDraft.DESCRIPTION_MAX_LENGTH);
        assertStatus(rejected, 400);
        assertText(rejectedJson, "code", TaskError.TASK_DESCRIPTION_INVALID.getCode());
        assertPointer(rejectedJson, "/description");
    }

    @Test
    void storesEveryScheduleShapeInTheEffectiveZone() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Json singleFields = new Json();
        singleFields.put("title", "Dzień");
        singleFields.put("startDate", "2025-07-01");
        Json rangeFields = new Json();
        rangeFields.put("title", "Zakres");
        rangeFields.put("startDate", "2025-07-01");
        rangeFields.put("endDateExclusive", "2025-07-04");
        Json spanFields = new Json();
        spanFields.put("title", "Czas");
        spanFields.put("startAt", "2025-07-01T09:00");
        spanFields.put("endAt", "2025-07-01T10:30");
        String singleBody = singleFields.text();
        String rangeBody = rangeFields.text();
        String spanBody = spanFields.text();

        // when
        JsonNode single = createTask(owner, singleBody);
        JsonNode range = createTask(owner, rangeBody);
        JsonNode timedRange = createTask(owner, spanBody);

        // then
        assertText(single, "startDate", "2025-07-01");
        assertNullField(single, "endDateExclusive");
        assertText(single, "zone", WARSAW);
        assertText(range, "endDateExclusive", "2025-07-04");
        assertText(timedRange, "startAt", "2025-07-01T09:00:00");
        assertText(timedRange, "endAt", "2025-07-01T10:30:00");
        assertText(timedRange, "zone", WARSAW);
    }

    @Test
    void reportsNullDueDayForATaskWithoutADeadline() throws Exception {
        // given
        Person owner = person("task-due-day-" + UUID.randomUUID());
        Json withoutSchedule = new Json().put("title", "Bez terminu");
        Json series =
                new Json().put("title", "Seria").put("startDate", "2025-07-01").put("recurrence", "DAILY");
        Json wholeDay = new Json().put("title", "Dzień").put("startDate", "2025-07-01");

        // when
        JsonNode without = createTask(owner, withoutSchedule.text());
        JsonNode recurring = createTask(owner, series.text());
        JsonNode day = createTask(owner, wholeDay.text());
        UUID dayId = UUID.fromString(text(day, "id"));
        JsonNode readBack = read(owner, dayId);

        // then
        assertNullField(without, "dueDay");
        assertNullField(recurring, "dueDay");
        assertText(day, "dueDay", "2025-07-01");
        assertText(readBack, "dueDay", "2025-07-01");
    }

    @Test
    void reportsTheDueDayInCreateReadUpdateListAndStateResponses() throws Exception {
        // given
        Person owner = person("task-due-day-" + UUID.randomUUID());
        Json created = new Json().put("title", "Dzień").put("startDate", "2025-07-01");
        JsonNode createResponse = createTask(owner, created.text());
        UUID id = UUID.fromString(text(createResponse, "id"));
        Json updated = new Json().put("title", "Dzień").put("startDate", "2025-07-02");

        // when
        MvcResult updateResult = callPut(owner, id, updated.text());
        JsonNode readBack = read(owner, id);
        MockHttpServletRequestBuilder completeRequest =
                post(TASKS_PATH + "/" + id + "/complete").with(login(owner)).with(csrf());
        MvcResult completeResult = perform(completeRequest);
        MockHttpServletRequestBuilder listRequest =
                get(TASKS_PATH).param("state", "ALL").with(login(owner));
        MvcResult listResult = perform(listRequest);
        JsonNode page = bodyJson(listResult);
        JsonNode listed = page.path("items").get(0);

        // then
        assertText(createResponse, "dueDay", "2025-07-01");
        assertText(bodyJson(updateResult), "dueDay", "2025-07-02");
        assertText(readBack, "dueDay", "2025-07-02");
        assertText(bodyJson(completeResult), "dueDay", "2025-07-02");
        assertText(listed, "dueDay", "2025-07-02");
    }

    @Test
    void rejectsAnInvalidScheduleWithItsCodeAndPointer() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Json mixedFields = new Json();
        mixedFields.put("title", "Mieszane");
        mixedFields.put("startDate", "2025-07-01");
        mixedFields.put("startAt", "2025-07-01T09:00");
        Json gapFields = new Json();
        gapFields.put("title", "Luka");
        gapFields.put("startAt", "2025-03-30T02:30");
        String mixed = mixedFields.text();
        String gap = gapFields.text();

        // when
        MvcResult mixedResult = callPost(owner, mixed);
        MvcResult gapResult = callPost(owner, gap);

        // then
        JsonNode mixedBody = bodyJson(mixedResult);
        JsonNode gapBody = bodyJson(gapResult);
        assertStatus(mixedResult, 400);
        assertText(mixedBody, "code", TaskError.INVALID_SCHEDULE.getCode());
        assertPointer(mixedBody, "/startAt");
        assertStatus(gapResult, 400);
        assertText(gapBody, "code", TaskError.INVALID_SCHEDULE.getCode());
        assertPointer(gapBody, "/startAt");
    }

    @Test
    void acceptsTheBoundaryYearsAndReadsThemBackThroughGet() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Json firstFields = new Json();
        firstFields.put("title", "Pierwszy dzień");
        firstFields.put("startDate", "2000-01-01");
        Json lastFields = new Json();
        lastFields.put("title", "Ostatni zakres");
        lastFields.put("startDate", "3000-12-31");
        lastFields.put("endDateExclusive", "3001-01-01");
        Json lastTimeFields = new Json();
        lastTimeFields.put("title", "Ostatnia minuta");
        lastTimeFields.put("startAt", "3000-12-31T23:59");

        // when
        JsonNode first = createTask(owner, firstFields.text());
        JsonNode last = createTask(owner, lastFields.text());
        JsonNode lastTime = createTask(owner, lastTimeFields.text());
        UUID firstId = UUID.fromString(text(first, "id"));
        UUID lastId = UUID.fromString(text(last, "id"));
        UUID lastTimeId = UUID.fromString(text(lastTime, "id"));
        JsonNode firstRead = read(owner, firstId);
        JsonNode lastRead = read(owner, lastId);
        JsonNode lastTimeRead = read(owner, lastTimeId);

        // then
        assertText(firstRead, "startDate", "2000-01-01");
        assertText(lastRead, "startDate", "3000-12-31");
        assertText(lastRead, "endDateExclusive", "3001-01-01");
        assertText(lastTimeRead, "startAt", "3000-12-31T23:59:00");
    }

    @Test
    void answers400WithTheScheduleCodeAndFieldOutsideTheAcceptedYears() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Json earlyFields = new Json();
        earlyFields.put("title", "Przed zakresem");
        earlyFields.put("startDate", "1999-12-31");
        Json lateFields = new Json();
        lateFields.put("title", "Po zakresie");
        lateFields.put("startDate", "3001-01-01");
        Json lateEndFields = new Json();
        lateEndFields.put("title", "Za daleki koniec");
        lateEndFields.put("startDate", "3000-12-31");
        lateEndFields.put("endDateExclusive", "3001-01-02");
        Json extremeFields = new Json();
        extremeFields.put("title", "Skrajna data");
        extremeFields.put("startDate", "+999999999-12-31");

        // when
        MvcResult earlyResult = callPost(owner, earlyFields.text());
        MvcResult lateResult = callPost(owner, lateFields.text());
        MvcResult lateEndResult = callPost(owner, lateEndFields.text());
        MvcResult extremeResult = callPost(owner, extremeFields.text());

        // then
        JsonNode earlyBody = bodyJson(earlyResult);
        JsonNode lateBody = bodyJson(lateResult);
        JsonNode lateEndBody = bodyJson(lateEndResult);
        JsonNode extremeBody = bodyJson(extremeResult);
        assertStatus(earlyResult, 400);
        assertText(earlyBody, "code", TaskError.INVALID_SCHEDULE.getCode());
        assertPointer(earlyBody, "/startDate");
        assertStatus(lateResult, 400);
        assertText(lateBody, "code", TaskError.INVALID_SCHEDULE.getCode());
        assertPointer(lateBody, "/startDate");
        assertStatus(lateEndResult, 400);
        assertText(lateEndBody, "code", TaskError.INVALID_SCHEDULE.getCode());
        assertPointer(lateEndBody, "/endDateExclusive");
        assertStatus(extremeResult, 400);
        assertText(extremeBody, "code", TaskError.INVALID_SCHEDULE.getCode());
        assertPointer(extremeBody, "/startDate");
    }

    @Test
    void rejectsAnUnknownFieldOnCreateAndUpdate() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Task task = taskOf(owner, "Strefa");
        Json createFields = new Json();
        createFields.put("title", "Strefa");
        createFields.put("startDate", "2025-07-01");
        createFields.put("zone", WARSAW);
        Json updateFields = new Json();
        updateFields.put("title", "Strefa");
        updateFields.put("unknown", "value");
        String create = createFields.text();
        String update = updateFields.text();

        // when
        MvcResult createResult = callPost(owner, create);
        MvcResult updateResult = callPut(owner, task.id(), update);

        // then
        JsonNode createBody = bodyJson(createResult);
        JsonNode updateBody = bodyJson(updateResult);
        assertStatus(createResult, 400);
        assertText(createBody, "code", "unknown_field");
        assertStatus(updateResult, 400);
        assertText(updateBody, "code", "unknown_field");
    }

    @Test
    void rejectsAnUnknownPriority() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Json fields = new Json();
        fields.put("title", "Priorytet");
        fields.put("priority", "URGENT");
        String body = fields.text();

        // when
        MvcResult result = callPost(owner, body);

        // then
        JsonNode response = bodyJson(result);
        assertStatus(result, 400);
        assertText(response, "code", "invalid_body");
    }

    @Test
    void keepsTheStoredZoneAndChangesItOnlyWhenTheRequestAsks() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Task task = taskOf(owner, "Strefa");
        Json changedFields = new Json();
        changedFields.put("title", "Nowa strefa");
        changedFields.put("startAt", "2025-07-01T09:00");
        changedFields.put("zone", NEW_YORK);
        Json keptFields = new Json();
        keptFields.put("title", "Bez strefy");
        keptFields.put("startAt", "2025-07-01T09:00");
        String changedBody = changedFields.text();
        String keptBody = keptFields.text();

        // when
        MvcResult changed = callPut(owner, task.id(), changedBody);
        MvcResult kept = callPut(owner, task.id(), keptBody);

        // then
        JsonNode changedJson = bodyJson(changed);
        JsonNode keptJson = bodyJson(kept);
        assertStatus(changed, 200);
        assertText(changedJson, "zone", NEW_YORK);
        assertText(changedJson, "startAt", "2025-07-01T09:00:00");
        assertStatus(kept, 200);
        assertText(keptJson, "zone", NEW_YORK);
        assertText(keptJson, "startAt", "2025-07-01T09:00:00");
    }

    @Test
    void putAddsAScheduleWithoutAZoneInTheEffectiveZoneOfThePerson() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Task task = taskOf(owner, "Bez harmonogramu");
        Json fields = new Json();
        fields.put("title", "Z harmonogramem");
        fields.put("startAt", "2025-07-01T09:00");
        String body = fields.text();

        // when
        MvcResult result = callPut(owner, task.id(), body);

        // then
        JsonNode response = bodyJson(result);
        assertStatus(result, 200);
        assertText(response, "zone", WARSAW);
        assertText(response, "startAt", "2025-07-01T09:00:00");
    }

    @Test
    void rejectsAnInvalidZoneAndAZoneWithoutASchedule() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Task task = taskOf(owner, "Strefa");
        Json invalidFields = new Json();
        invalidFields.put("title", "Zła");
        invalidFields.put("startAt", "2025-07-01T09:00");
        invalidFields.put("zone", "Mars/Olympus");
        Json withoutScheduleFields = new Json();
        withoutScheduleFields.put("title", "Bez harmonogramu");
        withoutScheduleFields.put("zone", WARSAW);
        String invalidBody = invalidFields.text();
        String withoutSchedule = withoutScheduleFields.text();

        // when
        MvcResult invalid = callPut(owner, task.id(), invalidBody);
        MvcResult withoutScheduleResult = callPut(owner, task.id(), withoutSchedule);

        // then
        JsonNode invalidJson = bodyJson(invalid);
        JsonNode withoutScheduleJson = bodyJson(withoutScheduleResult);
        assertStatus(invalid, 400);
        assertText(invalidJson, "code", TaskError.TASK_ZONE_INVALID.getCode());
        assertPointer(invalidJson, "/zone");
        assertStatus(withoutScheduleResult, 400);
        assertText(withoutScheduleJson, "code", TaskError.TASK_ZONE_INVALID.getCode());
    }

    @Test
    void computesOverdueFromTheInjectedClockAtTheDeadline() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Json deadlineFields = new Json();
        deadlineFields.put("title", "Termin");
        deadlineFields.put("startAt", "2025-07-01T09:00");
        String body = deadlineFields.text();
        JsonNode created = createTask(owner, body);
        UUID id = UUID.fromString(text(created, "id"));
        TestClock clock = bean(TestClock.class);

        // when
        clock.pinAt(Instant.parse("2025-07-01T06:59:59Z"));
        JsonNode before = read(owner, id);
        clock.pinAt(Instant.parse("2025-07-01T07:00:00Z"));
        JsonNode atDeadline = read(owner, id);
        clock.pinAt(Instant.parse("2025-07-01T07:00:01Z"));
        JsonNode after = read(owner, id);
        TaskService tasks = taskService();
        tasks.complete(owner.id(), id);
        JsonNode completed = read(owner, id);
        tasks.reopen(owner.id(), id);
        JsonNode reopened = read(owner, id);
        tasks.archive(owner.id(), id);
        JsonNode archived = read(owner, id);
        tasks.restore(owner.id(), id);
        JsonNode restored = read(owner, id);

        // then
        assertBoolean(before, "overdue", false);
        assertBoolean(atDeadline, "overdue", true);
        assertBoolean(after, "overdue", true);
        assertBoolean(completed, "overdue", false);
        assertBoolean(reopened, "overdue", true);
        assertBoolean(archived, "overdue", false);
        assertBoolean(restored, "overdue", true);
    }

    @Test
    void storesTheListOfTheTaskAndRejectsAnotherPersonsList() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        TaskList own = taskListOf(owner);
        TaskList foreign = taskListOf(other);
        String ownListId = own.id().toString();
        String foreignListId = foreign.id().toString();
        String missingListId = UUID.randomUUID().toString();
        Json ownFields = new Json();
        ownFields.put("title", "Lista");
        ownFields.put("listId", ownListId);
        Json foreignFields = new Json();
        foreignFields.put("title", "Cudza");
        foreignFields.put("listId", foreignListId);
        Json missingFields = new Json();
        missingFields.put("title", "Brak");
        missingFields.put("listId", missingListId);
        String ownBody = ownFields.text();
        String foreignBody = foreignFields.text();
        String missingBody = missingFields.text();

        // when
        MvcResult ownResult = callPost(owner, ownBody);
        MvcResult foreignResult = callPost(owner, foreignBody);
        MvcResult missingResult = callPost(owner, missingBody);

        // then
        JsonNode ownJson = bodyJson(ownResult);
        JsonNode foreignJson = bodyJson(foreignResult);
        assertStatus(ownResult, 201);
        assertText(ownJson, "listId", ownListId);
        assertStatus(foreignResult, 404);
        assertStatus(missingResult, 404);
        assertText(foreignJson, "code", TaskError.TASK_LIST_NOT_FOUND.getCode());
        assertPointer(foreignJson, "/listId");
    }

    @Test
    void putRejectsAnotherPersonsOrMissingListAndTag() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = taskOf(owner, "Zadanie");
        TaskList foreignList = taskListOf(other);
        Tag foreignTag = tagOf(other, "Cudzy");
        String foreignListId = foreignList.id().toString();
        String missingListId = UUID.randomUUID().toString();
        String foreignTagId = foreignTag.id().toString();
        String missingTagId = UUID.randomUUID().toString();
        Json foreignListFields = new Json();
        foreignListFields.put("title", "Cudza lista");
        foreignListFields.put("listId", foreignListId);
        Json missingListFields = new Json();
        missingListFields.put("title", "Brak listy");
        missingListFields.put("listId", missingListId);
        Json foreignTagFields = new Json();
        foreignTagFields.put("title", "Cudzy tag");
        foreignTagFields.put("tagIds", List.of(foreignTagId));
        Json missingTagFields = new Json();
        missingTagFields.put("title", "Brak tagu");
        missingTagFields.put("tagIds", List.of(missingTagId));
        String foreignListBody = foreignListFields.text();
        String missingListBody = missingListFields.text();
        String foreignTagBody = foreignTagFields.text();
        String missingTagBody = missingTagFields.text();

        // when
        MvcResult foreignListResult = callPut(owner, task.id(), foreignListBody);
        MvcResult missingListResult = callPut(owner, task.id(), missingListBody);
        MvcResult foreignTagResult = callPut(owner, task.id(), foreignTagBody);
        MvcResult missingTagResult = callPut(owner, task.id(), missingTagBody);

        // then
        JsonNode foreignListJson = bodyJson(foreignListResult);
        JsonNode foreignTagJson = bodyJson(foreignTagResult);
        assertStatus(foreignListResult, 404);
        assertText(foreignListJson, "code", TaskError.TASK_LIST_NOT_FOUND.getCode());
        assertPointer(foreignListJson, "/listId");
        assertStatus(missingListResult, 404);
        assertStatus(foreignTagResult, 404);
        assertText(foreignTagJson, "code", TagError.TAG_NOT_FOUND.getCode());
        assertPointer(foreignTagJson, "/tags");
        assertStatus(missingTagResult, 404);
    }

    @Test
    void attachesOwnTagsAndCollapsesRepeatedIds() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Tag own = tagOf(owner, "Praca");
        Tag foreign = tagOf(other, "Cudzy");
        String ownTagId = own.id().toString();
        String foreignTagId = foreign.id().toString();
        String missingTagId = UUID.randomUUID().toString();
        Json ownFields = new Json();
        ownFields.put("title", "Tagi");
        ownFields.put("tagIds", List.of(ownTagId, ownTagId));
        Json foreignFields = new Json();
        foreignFields.put("title", "Cudzy tag");
        foreignFields.put("tagIds", List.of(foreignTagId));
        Json missingFields = new Json();
        missingFields.put("title", "Brak tagu");
        missingFields.put("tagIds", List.of(missingTagId));
        String ownBody = ownFields.text();
        String foreignBody = foreignFields.text();
        String missingBody = missingFields.text();

        // when
        MvcResult ownResult = callPost(owner, ownBody);
        MvcResult foreignResult = callPost(owner, foreignBody);
        MvcResult missingResult = callPost(owner, missingBody);

        // then
        JsonNode ownJson = bodyJson(ownResult);
        JsonNode foreignJson = bodyJson(foreignResult);
        UUID ownId = UUID.fromString(text(ownJson, "id"));
        JsonNode readBack = read(owner, ownId);
        Long assignments = jdbc().sql("select count(*) from task_tag where task_id = ?")
                .param(ownId)
                .query(Long.class)
                .single();
        assertStatus(ownResult, 201);
        assertSize(ownJson, "tagIds", 1);
        assertElement(ownJson, "tagIds", ownTagId);
        assertSize(readBack, "tagIds", 1);
        assertElement(readBack, "tagIds", ownTagId);
        assertThat(assignments).isEqualTo(1L);
        assertStatus(foreignResult, 404);
        assertStatus(missingResult, 404);
        assertText(foreignJson, "code", TagError.TAG_NOT_FOUND.getCode());
        assertPointer(foreignJson, "/tags");
    }

    @Test
    void acceptsTwentyDistinctTagsAndRejectsTwentyOne() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        TagService tags = bean(TagService.class);
        List<String> atLimit = new ArrayList<>();
        List<String> overLimit = new ArrayList<>();
        for (int index = 0; index < TaskDraft.TAG_LIMIT + 1; index++) {
            Tag tag = tags.create(owner.id(), new TagDraft("Tag-" + index, null));
            String tagId = tag.id().toString();
            overLimit.add(tagId);
            if (index < TaskDraft.TAG_LIMIT) {
                atLimit.add(tagId);
            }
        }
        Json atLimitFields = new Json();
        atLimitFields.put("title", "Dwadzieścia tagów");
        atLimitFields.put("tagIds", atLimit);
        Json overLimitFields = new Json();
        overLimitFields.put("title", "Dwadzieścia jeden tagów");
        overLimitFields.put("tagIds", overLimit);
        String atLimitBody = atLimitFields.text();
        String overLimitBody = overLimitFields.text();

        // when
        MvcResult accepted = callPost(owner, atLimitBody);
        MvcResult rejected = callPost(owner, overLimitBody);

        // then
        JsonNode rejectedJson = bodyJson(rejected);
        assertStatus(accepted, 201);
        assertSize(bodyJson(accepted), "tagIds", TaskDraft.TAG_LIMIT);
        assertStatus(rejected, 400);
        assertText(rejectedJson, "code", TaskError.TASK_TAGS_TOO_MANY.getCode());
        assertPointer(rejectedJson, "/tags");
    }

    @Test
    void rejectsANullTagId() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Json fields = new Json();
        fields.put("title", "Null tag");
        fields.put("tagIds", Collections.singletonList(null));
        String body = fields.text();

        // when
        MvcResult result = callPost(owner, body);

        // then
        JsonNode response = bodyJson(result);
        assertStatus(result, 404);
        assertText(response, "code", TagError.TAG_NOT_FOUND.getCode());
        assertPointer(response, "/tags");
    }

    @Test
    void putReplacesTheWholeTask() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Praca");
        TaskList list = taskListOf(owner);
        String tagId = tag.id().toString();
        String listId = list.id().toString();
        Json fullFields = new Json();
        fullFields.put("title", "Pełne");
        fullFields.put("description", "Opis");
        fullFields.put("priority", TaskPriority.HIGH.name());
        fullFields.put("listId", listId);
        fullFields.put("tagIds", List.of(tagId));
        fullFields.put("startDate", "2025-07-01");
        String full = fullFields.text();
        JsonNode created = createTask(owner, full);
        UUID id = UUID.fromString(text(created, "id"));
        Json minimalFields = new Json();
        minimalFields.put("title", "Nowe");
        String minimal = minimalFields.text();

        // when
        MvcResult result = callPut(owner, id, minimal);
        JsonNode readBack = read(owner, id);

        // then
        JsonNode response = bodyJson(result);
        Long assignments = jdbc().sql("select count(*) from task_tag where task_id = ?")
                .param(id)
                .query(Long.class)
                .single();
        assertStatus(result, 200);
        assertText(response, "title", "Nowe");
        assertNullField(response, "description");
        assertText(response, "priority", TaskPriority.NONE.name());
        assertNullField(response, "listId");
        assertEmptyArray(response, "tagIds");
        assertNullField(response, "startDate");
        assertEmptyArray(readBack, "tagIds");
        assertThat(assignments).isZero();
    }

    @Test
    void putStoresTheTagsAndAGetReadsThemBack() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Tag first = tagOf(owner, "Pierwszy");
        Tag second = tagOf(owner, "Drugi");
        Task task = taskOf(owner, "Tagi");
        String firstId = first.id().toString();
        String secondId = second.id().toString();
        Json fields = new Json();
        fields.put("title", "Nowe tagi");
        fields.put("tagIds", List.of(firstId, secondId));
        String body = fields.text();

        // when
        MvcResult result = callPut(owner, task.id(), body);
        JsonNode readBack = read(owner, task.id());

        // then
        JsonNode response = bodyJson(result);
        Long assignments = jdbc().sql("select count(*) from task_tag where task_id = ?")
                .param(task.id())
                .query(Long.class)
                .single();
        assertStatus(result, 200);
        assertThat(elements(response, "tagIds")).containsExactlyInAnyOrder(firstId, secondId);
        assertThat(elements(readBack, "tagIds")).containsExactlyInAnyOrder(firstId, secondId);
        assertThat(assignments).isEqualTo(2L);
    }

    @Test
    void deletesTheTaskAndItsTagAssignments() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Praca");
        String tagId = tag.id().toString();
        Json fields = new Json();
        fields.put("title", "Do usunięcia");
        fields.put("tagIds", List.of(tagId));
        String body = fields.text();
        JsonNode created = createTask(owner, body);
        UUID id = UUID.fromString(text(created, "id"));

        // when
        MvcResult result = callDelete(owner, id);
        MvcResult afterDelete = callGet(owner, id);

        // then
        Long tasks = jdbc().sql("select count(*) from task where id = ?")
                .param(id)
                .query(Long.class)
                .single();
        Long assignments = jdbc().sql("select count(*) from task_tag where task_id = ?")
                .param(id)
                .query(Long.class)
                .single();
        assertStatus(result, 204);
        assertStatus(afterDelete, 404);
        assertThat(tasks).isZero();
        assertThat(assignments).isZero();
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void logsTheCreationAndDeletionWithTheTaskIdButNeverTheTitle(CapturedOutput output) throws Exception {
        // given
        Person owner = person("task-log-" + UUID.randomUUID());
        String title = "Secret title " + UUID.randomUUID();
        String personId = owner.id().value().toString();
        Json fields = new Json();
        fields.put("title", title);

        // when
        JsonNode created = createTask(owner, fields.text());
        UUID id = UUID.fromString(text(created, "id"));
        MvcResult deletion = callDelete(owner, id);

        // then
        assertStatus(deletion, 204);
        assertThat(logLineWith(output, id, "Created task")).contains("INFO", personId);
        assertThat(logLineWith(output, id, "Deleted task")).contains("INFO", personId);
        assertThat(output.getOut()).doesNotContain(title);
    }

    @Test
    void deletingATagRemovesItsAssignmentsAndKeepsTheTask() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Praca");
        String tagId = tag.id().toString();
        Json fields = new Json();
        fields.put("title", "Z tagiem");
        fields.put("tagIds", List.of(tagId));
        String body = fields.text();
        JsonNode created = createTask(owner, body);
        UUID id = UUID.fromString(text(created, "id"));

        // when
        MvcResult deletion = callDeleteTag(owner, tag.id());
        JsonNode afterDelete = read(owner, id);

        // then
        Long assignments = jdbc().sql("select count(*) from task_tag where tag_id = ?")
                .param(tag.id())
                .query(Long.class)
                .single();
        assertStatus(deletion, 204);
        assertEmptyArray(afterDelete, "tagIds");
        assertThat(assignments).isZero();
    }

    @Test
    void theDatabaseEnforcesTheTaskSchema() {
        // given
        Person owner = person("task-schema-" + UUID.randomUUID());
        Person other = person("task-schema-other-" + UUID.randomUUID());
        TaskList otherList = taskListOf(other);
        Task otherTask = taskOf(other, "Cudze zadanie");
        Tag ownerTag = tagOf(owner, "Własny");
        UUID ownerId = owner.id().value();
        String zonedWithoutDates =
                "insert into task (id, person_id, title, priority, zone, list_position, created_at, updated_at)"
                        + " values (?, ?, 'Bez terminów', 'NONE', 'Europe/Warsaw', 1, now(), now())";
        String reversedRange = "insert into task"
                + " (id, person_id, title, priority, zone, list_position, start_date, end_date_exclusive,"
                + " created_at, updated_at)"
                + " values (?, ?, 'Zły zakres', 'NONE', 'Europe/Warsaw', 1, DATE '2025-07-02', DATE '2025-07-01',"
                + " now(), now())";

        // when
        // then
        assertThatThrownBy(() -> insertTask(zonedWithoutDates, ownerId))
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(() -> insertTask(reversedRange, ownerId))
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(() -> insertTaskWithList(ownerId, otherList.id()))
                .as("a task cannot point at another person's list")
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(() -> insertAssignment(ownerId, otherTask.id(), ownerTag.id()))
                .as("an assignment cannot point at another person's task")
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void aTagDeletionWaitsForThePersonLock() throws Exception {
        // given
        Person owner = person("task-tag-lock-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Dom");
        ExecutorService executor = Executors.newFixedThreadPool(PARALLEL_THREADS);
        CountDownLatch locked = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        TransactionTemplate transaction = transaction();
        try {
            Future<Void> holder = executor.submit(() -> {
                transaction.executeWithoutResult(status -> {
                    bean(PersonService.class).lock(owner.id());
                    locked.countDown();
                    await(release);
                });
                return null;
            });
            assertThat(locked.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();

            // when
            MockHttpServletRequestBuilder deletionRequest = deleteTag(owner, tag.id());
            Future<Integer> deletion = executor.submit(() -> statusOfRequest(deletionRequest));
            awaitBlockedDatabaseLock();
            boolean finishedBeforeRelease = deletion.isDone();
            release.countDown();
            int deletingStatus = deletion.get(WAIT_SECONDS, TimeUnit.SECONDS);
            holder.get(WAIT_SECONDS, TimeUnit.SECONDS);
            boolean stored = tagService().find(owner.id(), tag.id()).isPresent();

            // then
            assertThat(finishedBeforeRelease).isFalse();
            assertThat(deletingStatus).isEqualTo(204);
            assertThat(stored).isFalse();
        } finally {
            release.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void anUpdateWithoutAZoneKeepsTheZoneChangedWhileItWaitedForThePersonLock() throws Exception {
        // given
        Person owner = person("task-put-lock-" + UUID.randomUUID());
        Task task = taskOf(owner, "Strefa");
        Json fields = new Json();
        fields.put("title", "Bez strefy");
        fields.put("startAt", "2025-07-01T09:00");
        String body = fields.text();
        ExecutorService executor = Executors.newFixedThreadPool(PARALLEL_THREADS);
        CountDownLatch locked = new CountDownLatch(1);
        CountDownLatch requestWaiting = new CountDownLatch(1);
        CountDownLatch zoneChanged = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        TransactionTemplate transaction = transaction();
        try {
            Future<Void> holder = executor.submit(() -> {
                transaction.executeWithoutResult(status -> {
                    bean(PersonService.class).lock(owner.id());
                    locked.countDown();
                    await(requestWaiting);
                    changeZoneInTheHoldingTransaction(owner, task);
                    zoneChanged.countDown();
                    await(release);
                });
                return null;
            });
            assertThat(locked.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();

            // when
            MockHttpServletRequestBuilder updateRequest = putTask(owner, task.id(), body);
            Future<Integer> update = executor.submit(() -> statusOfRequest(updateRequest));
            awaitBlockedDatabaseLock();
            boolean finishedBeforeRelease = update.isDone();
            requestWaiting.countDown();
            assertThat(zoneChanged.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            release.countDown();
            int updateStatus = update.get(WAIT_SECONDS, TimeUnit.SECONDS);
            holder.get(WAIT_SECONDS, TimeUnit.SECONDS);
            JsonNode readBack = read(owner, task.id());

            // then
            assertThat(finishedBeforeRelease).isFalse();
            assertThat(updateStatus).isEqualTo(200);
            assertText(readBack, "zone", NEW_YORK);
        } finally {
            release.countDown();
            requestWaiting.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void deletingANonEmptyListAnswersConflict() throws Exception {
        // given
        Person owner = person("task-" + UUID.randomUUID());
        TaskList list = taskListOf(owner);
        Task task = taskOf(owner, "Na liście");
        TaskDraft onList = new TaskDraft(
                "Na liście", null, TaskPriority.NONE, list.id(), List.of(), null, null, null, null, null, null, null);
        taskService().update(owner.id(), task.id(), onList, null);

        // when
        MvcResult refused = callDeleteList(owner, list.id());
        MvcResult taskDeletion = callDelete(owner, task.id());
        MvcResult accepted = callDeleteList(owner, list.id());

        // then
        JsonNode refusedJson = bodyJson(refused);
        assertStatus(refused, 409);
        assertText(refusedJson, "code", TaskError.TASK_LIST_NOT_EMPTY.getCode());
        assertStatus(taskDeletion, 204);
        assertStatus(accepted, 204);
    }

    @Test
    void parallelTaskWritesAndListDeletionNeverLeaveAnOrphan() throws Exception {
        // given
        Person owner = person("task-parallel-" + UUID.randomUUID());
        ExecutorService executor = Executors.newFixedThreadPool(PARALLEL_THREADS);
        try {
            for (int round = 0; round < PARALLEL_ROUNDS; round++) {
                // when
                RaceResult result = race(executor, owner, round % 2 == 0);
                // then
                verifyRaceResult(owner, result);
            }
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void tagUsageCountsTasksAndListingRunsAConstantNumberOfQueries() throws Exception {
        // given
        Person owner = person("task-tags-" + UUID.randomUUID());
        TagService tags = bean(TagService.class);
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);
        Tag first = tags.create(owner.id(), new TagDraft("Pierwszy", null));
        String firstTagId = first.id().toString();
        Json firstFields = new Json();
        firstFields.put("title", "Jeden");
        firstFields.put("tagIds", List.of(firstTagId));
        String firstTask = firstFields.text();
        createTask(owner, firstTask);

        // when
        counting.reset();
        tags.list(owner.id(), new PageQuery(null, PageQuery.MAX_SIZE, null));
        int oneTagQueries = counting.selectCount();
        for (int index = 0; index < MANY_TAGS; index++) {
            Tag extra = tags.create(owner.id(), new TagDraft("Tag-" + index, null));
            String extraTagId = extra.id().toString();
            Json extraFields = new Json();
            extraFields.put("title", "Zadanie-" + index);
            extraFields.put("tagIds", List.of(extraTagId));
            String extraTask = extraFields.text();
            createTask(owner, extraTask);
        }
        counting.reset();
        tags.list(owner.id(), new PageQuery(null, PageQuery.MAX_SIZE, null));
        int manyTagQueries = counting.selectCount();
        MvcResult result = callGetTags(owner);

        // then
        JsonNode page = bodyJson(result);
        JsonNode firstTag = tagItem(page, firstTagId);
        assertThat(manyTagQueries).isEqualTo(oneTagQueries).isGreaterThan(0);
        assertLong(firstTag, "usageCount", 1L);
    }

    private RaceResult race(ExecutorService executor, Person owner, boolean create) throws Exception {
        TaskList list = taskListOf(owner);
        CountDownLatch ready = new CountDownLatch(PARALLEL_THREADS);
        CountDownLatch start = new CountDownLatch(1);
        Callable<Integer> write;
        if (create) {
            write = gated(ready, start, () -> createOnce(owner, list));
        } else {
            Task existing = taskOf(owner, "Do przeniesienia");
            write = gated(ready, start, () -> moveOnce(owner, list, existing));
        }
        Callable<Integer> removal = gated(ready, start, () -> deleteListOnce(owner, list.id()));
        Future<Integer> writeFuture = executor.submit(write);
        Future<Integer> removalFuture = executor.submit(removal);
        assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
        start.countDown();
        int writeStatus = writeFuture.get(WAIT_SECONDS, TimeUnit.SECONDS);
        int removalStatus = removalFuture.get(WAIT_SECONDS, TimeUnit.SECONDS);
        return new RaceResult(writeStatus, removalStatus, list.id());
    }

    private int createOnce(Person owner, TaskList list) throws Exception {
        String listId = list.id().toString();
        Json fields = new Json();
        fields.put("title", "Równoległe");
        fields.put("listId", listId);
        String body = fields.text();
        MockHttpServletRequestBuilder request = postTask(owner, body);
        return statusOf(perform(request));
    }

    private int moveOnce(Person owner, TaskList list, Task existing) throws Exception {
        String listId = list.id().toString();
        Json fields = new Json();
        fields.put("title", "Przeniesione");
        fields.put("listId", listId);
        String body = fields.text();
        MockHttpServletRequestBuilder request = putTask(owner, existing.id(), body);
        return statusOf(perform(request));
    }

    private int deleteListOnce(Person owner, UUID listId) throws Exception {
        MockHttpServletRequestBuilder request = deleteTaskList(owner, listId);
        return statusOf(perform(request));
    }

    private void changeZoneInTheHoldingTransaction(Person owner, Task task) {
        TaskDraft draft = new TaskDraft(
                "Strefa",
                null,
                TaskPriority.NONE,
                null,
                List.of(),
                null,
                null,
                LocalDateTime.of(2025, 7, 1, 9, 0),
                null,
                NEW_YORK,
                null,
                null);
        taskService().update(owner.id(), task.id(), draft, null);
    }

    private void insertTask(String sql, UUID owner) {
        jdbc().sql(sql).param(UUID.randomUUID()).param(owner).update();
    }

    private void insertTaskWithList(UUID owner, UUID listId) {
        jdbc().sql("insert into task (id, person_id, title, priority, list_id, list_position, created_at, updated_at)"
                        + " values (?, ?, 'Cudza lista', 'NONE', ?, 1, now(), now())")
                .param(UUID.randomUUID())
                .param(owner)
                .param(listId)
                .update();
    }

    private void insertAssignment(UUID owner, UUID taskId, UUID tagId) {
        jdbc().sql("insert into task_tag (id, person_id, task_id, tag_id, created_at, updated_at)"
                        + " values (?, ?, ?, ?, now(), now())")
                .param(UUID.randomUUID())
                .param(owner)
                .param(taskId)
                .param(tagId)
                .update();
    }

    private TransactionTemplate transaction() {
        return new TransactionTemplate(bean(PlatformTransactionManager.class));
    }

    private void awaitBlockedDatabaseLock() {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(LOCK_WAIT_SECONDS);
        while (!hasBlockedDatabaseLock()) {
            assertThat(System.nanoTime())
                    .as("the request never waited for the person lock")
                    .isLessThan(deadline);
            pause();
        }
    }

    private boolean hasBlockedDatabaseLock() {
        Long waiting = jdbc().sql("select count(*) from pg_locks where not granted")
                .query(Long.class)
                .single();
        return waiting > 0;
    }

    private static void pause() {
        try {
            TimeUnit.MILLISECONDS.sleep(LOCK_POLL_MILLIS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while waiting for the database lock.", exception);
        }
    }

    private static void await(CountDownLatch latch) {
        try {
            if (!latch.await(WAIT_SECONDS, TimeUnit.SECONDS)) {
                throw new IllegalStateException("Timed out waiting for the test latch.");
            }
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while waiting for the test latch.", exception);
        }
    }

    private int statusOfRequest(MockHttpServletRequestBuilder request) throws Exception {
        return statusOf(perform(request));
    }

    private void verifyRaceResult(Person owner, RaceResult result) throws Exception {
        int writeStatus = result.writeStatus();
        int removalStatus = result.removalStatus();
        UUID ownerId = owner.id().value();
        assertThat(writeStatus).isIn(201, 200, 404);
        assertThat(removalStatus).isIn(204, 409);
        assertThat(writeStatus == 404).isEqualTo(removalStatus == 204);
        Long stored = jdbc().sql("select count(*) from task where person_id = ? and list_id = ?")
                .param(ownerId)
                .param(result.listId())
                .query(Long.class)
                .single();
        assertThat(stored).isEqualTo(writeStatus == 404 ? 0L : 1L);
        boolean listStored = taskListService().find(owner.id(), result.listId()).isPresent();
        assertThat(listStored).isEqualTo(removalStatus == 409);
    }

    private JsonNode createTask(Person owner, String body) throws Exception {
        MvcResult result = callPost(owner, body);
        assertStatus(result, 201);
        return bodyJson(result);
    }

    private JsonNode read(Person owner, UUID id) throws Exception {
        MvcResult result = callGet(owner, id);
        assertStatus(result, 200);
        return bodyJson(result);
    }

    private Task taskOf(Person owner, String title) {
        TaskDraft draft = new TaskDraft(
                title, null, TaskPriority.NONE, null, List.of(), null, null, null, null, null, null, null);
        return taskService().create(owner.id(), draft);
    }

    private TaskList taskListOf(Person owner) {
        return taskListService().create(owner.id(), new TaskListDraft("Lista"));
    }

    private Tag tagOf(Person owner, String name) {
        return tagService().create(owner.id(), new TagDraft(name, null));
    }

    private TaskService taskService() {
        return bean(TaskService.class);
    }

    private TaskListService taskListService() {
        return bean(TaskListService.class);
    }

    private TagService tagService() {
        return bean(TagService.class);
    }

    private MvcResult callPost(Person owner, String body) throws Exception {
        MockHttpServletRequestBuilder request = postTask(owner, body);
        return perform(request);
    }

    private MvcResult callGet(Person owner, UUID id) throws Exception {
        MockHttpServletRequestBuilder request = getTask(owner, id);
        return perform(request);
    }

    private MvcResult callPut(Person owner, UUID id, String body) throws Exception {
        MockHttpServletRequestBuilder request = putTask(owner, id, body);
        return perform(request);
    }

    private MvcResult callDelete(Person owner, UUID id) throws Exception {
        MockHttpServletRequestBuilder request = deleteTask(owner, id);
        return perform(request);
    }

    private MvcResult callDeleteList(Person owner, UUID id) throws Exception {
        MockHttpServletRequestBuilder request = deleteTaskList(owner, id);
        return perform(request);
    }

    private MvcResult callDeleteTag(Person owner, UUID id) throws Exception {
        MockHttpServletRequestBuilder request = deleteTag(owner, id);
        return perform(request);
    }

    private MvcResult callGetTags(Person owner) throws Exception {
        MockHttpServletRequestBuilder request =
                get(TAGS_PATH).param("size", Integer.toString(PAGE_SIZE)).with(login(owner));
        return perform(request);
    }

    private MockHttpServletRequestBuilder postTask(Person owner, String body) {
        return post(TASKS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private MockHttpServletRequestBuilder getTask(Person owner, UUID id) {
        String path = TASK_PATH.replace("{id}", id.toString());
        return get(path).with(login(owner));
    }

    private MockHttpServletRequestBuilder putTask(Person owner, UUID id, String body) {
        String path = TASK_PATH.replace("{id}", id.toString());
        return put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private MockHttpServletRequestBuilder deleteTask(Person owner, UUID id) {
        String path = TASK_PATH.replace("{id}", id.toString());
        return delete(path).with(login(owner)).with(csrf());
    }

    private MockHttpServletRequestBuilder deleteTaskList(Person owner, UUID id) {
        String path = TASKS_LIST_PATH + "/" + id;
        return delete(path).with(login(owner)).with(csrf());
    }

    private MockHttpServletRequestBuilder deleteTag(Person owner, UUID id) {
        String path = TAGS_PATH + "/" + id;
        return delete(path).with(login(owner)).with(csrf());
    }

    private static String logLineWith(CapturedOutput output, UUID id, String fragment) {
        return output.getOut()
                .lines()
                .filter(line -> line.contains(id.toString()) && line.contains(fragment))
                .findFirst()
                .orElse("");
    }

    private JsonNode bodyJson(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    private static void assertStatus(MvcResult result, int expected) {
        int status = statusOf(result);
        assertThat(status).isEqualTo(expected);
    }

    private static void assertText(JsonNode node, String field, String expected) {
        String actual = node.path(field).asString();
        assertThat(actual).isEqualTo(expected);
    }

    private static String text(JsonNode node, String field) {
        return node.path(field).asString();
    }

    private static void assertNullField(JsonNode node, String field) {
        JsonNode value = node.path(field);
        assertThat(value.isNull()).as(field).isTrue();
    }

    private static void assertEmptyArray(JsonNode node, String field) {
        JsonNode value = node.path(field);
        assertThat(value.isArray()).as(field).isTrue();
        assertThat(value.isEmpty()).as(field).isTrue();
    }

    private static void assertSize(JsonNode node, String field, int expected) {
        JsonNode value = node.path(field);
        int size = value.size();
        assertThat(size).as(field).isEqualTo(expected);
    }

    private static void assertElement(JsonNode node, String field, String expected) {
        JsonNode value = node.path(field);
        String element = value.get(0).asString();
        assertThat(element).as(field).isEqualTo(expected);
    }

    private static List<String> elements(JsonNode node, String field) {
        List<String> values = new ArrayList<>();
        node.path(field).forEach(item -> values.add(item.asString()));
        return values;
    }

    private static void assertBoolean(JsonNode node, String field, boolean expected) {
        JsonNode value = node.path(field);
        assertThat(value.isBoolean()).as(field).isTrue();
        assertThat(value.asBoolean()).as(field).isEqualTo(expected);
    }

    private static void assertLong(JsonNode node, String field, long expected) {
        long value = node.path(field).asLong();
        assertThat(value).as(field).isEqualTo(expected);
    }

    private static void assertPointer(JsonNode body, String expected) {
        JsonNode errors = body.path("errors");
        String pointer = errors.get(0).path("pointer").asString();
        assertThat(pointer).isEqualTo(expected);
    }

    private static JsonNode tagItem(JsonNode page, String id) {
        for (JsonNode item : page.path("items")) {
            if (item.path("id").asString().equals(id)) {
                return item;
            }
        }
        throw new AssertionError("The tag " + id + " is not on the page.");
    }

    private static <T> Callable<T> gated(CountDownLatch ready, CountDownLatch start, Callable<T> action) {
        return () -> {
            ready.countDown();
            start.await();
            return action.call();
        };
    }

    /** A JSON request body built field by field so every call argument stays simple (ADR 0006). */
    private static final class Json {

        private final Map<String, Object> fields = new LinkedHashMap<>();

        Json put(String key, Object value) {
            fields.put(key, value);
            return this;
        }

        String text() throws Exception {
            return MAPPER.writeValueAsString(fields);
        }
    }

    /** The two statuses of one race and the id of the list both requests addressed. */
    private record RaceResult(int writeStatus, int removalStatus, UUID listId) {}
}
