package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import dev.velma.identity.Person;
import dev.velma.identity.profile.ProfileService;
import dev.velma.tags.Tag;
import dev.velma.tags.TagDraft;
import dev.velma.tags.TagService;
import dev.velma.tasks.internal.TaskListing;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.slf4j.LoggerFactory;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** The list of one person's tasks: filters, state, deadline window, overdue, tags, sorting and paging. */
class TaskListingIntegrationTest extends SecurityIntegrationTest {

    private static final String TASKS_PATH = "/api/v1/tasks";

    private static final String NEW_YORK = "America/New_York";

    private static final String KIRITIMATI = "Pacific/Kiritimati";

    private static final int MANY_TASKS = 21;

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @AfterEach
    void clearClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void filtersByListInboxAndTagAndCombinesThemWithAnd() throws Exception {
        // given
        Person owner = person("task-filter-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        TaskList otherList = taskListOf(owner, "Inna");
        Tag tag = tagOf(owner, "Praca");
        String listId = list.id().toString();
        String otherListId = otherList.id().toString();
        String tagId = tag.id().toString();
        createTask(owner, "W liście", "listId", listId, "tagIds", List.of(tagId));
        createTask(owner, "Inna lista", "listId", otherListId);
        createTask(owner, "Skrzynka", "tagIds", List.of(tagId));

        // when
        JsonNode inList = pageOf(owner, params("listId", listId));
        JsonNode inbox = pageOf(owner, params("inbox", "true"));
        JsonNode tagged = pageOf(owner, params("tagId", tagId));
        JsonNode combined = pageOf(owner, params("listId", listId, "tagId", tagId));

        // then
        assertThat(titles(inList)).containsExactly("W liście");
        assertThat(titles(inbox)).containsExactly("Skrzynka");
        assertThat(titles(tagged)).containsExactlyInAnyOrder("W liście", "Skrzynka");
        assertThat(titles(combined)).containsExactly("W liście");
    }

    @Test
    void rejectsTheListAndInboxTogetherAndAnUnknownState() throws Exception {
        // given
        Person owner = person("task-filter-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        String listId = list.id().toString();
        MockHttpServletRequestBuilder both =
                get(TASKS_PATH).param("listId", listId).param("inbox", "true").with(login(owner));
        MockHttpServletRequestBuilder unknownState =
                get(TASKS_PATH).param("state", "OPENED").with(login(owner));

        // when
        MvcResult bothResult = perform(both);
        MvcResult stateResult = perform(unknownState);

        // then
        assertThat(statusOf(bothResult)).isEqualTo(400);
        assertThat(statusOf(stateResult)).isEqualTo(400);
        assertThat(codeOf(bothResult)).isEqualTo(TaskError.INVALID_TASK_FILTER.getCode());
        assertThat(codeOf(stateResult)).isEqualTo(TaskError.INVALID_TASK_FILTER.getCode());
    }

    @Test
    void rejectsAStateOutsideThePublishedValues() throws Exception {
        // given
        Person owner = person("task-state-" + UUID.randomUUID());
        MockHttpServletRequestBuilder request =
                get(TASKS_PATH).param("state", "open").with(login(owner));

        // when
        MvcResult result = perform(request);

        // then
        assertThat(statusOf(result)).isEqualTo(400);
        assertThat(codeOf(result)).isEqualTo(TaskError.INVALID_TASK_FILTER.getCode());
    }

    @Test
    void rejectsADeadlineWindowOutsideTheScheduleYears() throws Exception {
        // given
        Person owner = person("task-deadline-" + UUID.randomUUID());
        MockHttpServletRequestBuilder beforeRange =
                get(TASKS_PATH).param("dueFrom", "1999-12-31").with(login(owner));
        MockHttpServletRequestBuilder afterRange =
                get(TASKS_PATH).param("dueTo", "3001-01-01").with(login(owner));
        MockHttpServletRequestBuilder absurdFrom =
                get(TASKS_PATH).param("dueFrom", "+999999999-12-31").with(login(owner));
        MockHttpServletRequestBuilder absurdTo =
                get(TASKS_PATH).param("dueTo", "+999999999-12-31").with(login(owner));

        // when
        List<MvcResult> results =
                List.of(perform(beforeRange), perform(afterRange), perform(absurdFrom), perform(absurdTo));

        // then
        assertThat(results).allSatisfy(result -> {
            assertThat(statusOf(result)).isEqualTo(400);
            assertThat(codeOf(result)).isEqualTo(TaskError.INVALID_TASK_FILTER.getCode());
        });
    }

    @Test
    void defaultsToOpenAndSelectsCompletedArchivedAndAll() throws Exception {
        // given
        Person owner = person("task-state-" + UUID.randomUUID());
        Task open = taskOf(owner, "Otwarte", TaskPriority.NONE, null);
        Task completed = taskOf(owner, "Ukończone", TaskPriority.NONE, null);
        Task archived = taskOf(owner, "Zarchiwizowane", TaskPriority.NONE, null);
        Task completedArchived = taskOf(owner, "Ukończone i zarchiwizowane", TaskPriority.NONE, null);
        taskService().complete(owner.id(), completed.id());
        taskService().archive(owner.id(), archived.id());
        taskService().complete(owner.id(), completedArchived.id());
        taskService().archive(owner.id(), completedArchived.id());

        // when
        JsonNode defaultPage = pageOf(owner, Map.of());
        JsonNode completedPage = pageOf(owner, params("state", "COMPLETED"));
        JsonNode archivedPage = pageOf(owner, params("state", "ARCHIVED"));
        JsonNode allPage = pageOf(owner, params("state", "ALL"));

        // then
        assertThat(titles(defaultPage)).containsExactly(open.title());
        assertThat(titles(completedPage)).containsExactly(completed.title());
        assertThat(titles(archivedPage)).containsExactlyInAnyOrder(archived.title(), completedArchived.title());
        assertThat(titles(allPage))
                .containsExactlyInAnyOrder(
                        open.title(), completed.title(), archived.title(), completedArchived.title());
    }

    @Test
    void filtersWholeDayPointAndRangeDeadlines() throws Exception {
        // given
        Person owner = person("task-deadline-" + UUID.randomUUID());
        createTask(owner, "Cały dzień", "startDate", "2025-07-01");
        createTask(owner, "Zakres dni", "startDate", "2025-07-01", "endDateExclusive", "2025-07-03");
        createTask(owner, "Punkt", "startAt", "2025-07-01T09:00");
        createTask(owner, "Zakres czasu", "startAt", "2025-07-01T09:00", "endAt", "2025-07-02T10:00");
        createTask(owner, "Powtarzalne", "startDate", "2025-07-01", "recurrence", "DAILY");
        createTask(owner, "Bez harmonogramu");

        // when
        JsonNode firstDay = pageOf(owner, params("dueFrom", "2025-07-01", "dueTo", "2025-07-01"));
        JsonNode secondDay = pageOf(owner, params("dueFrom", "2025-07-02", "dueTo", "2025-07-02"));
        JsonNode thirdDay = pageOf(owner, params("dueFrom", "2025-07-03", "dueTo", "2025-07-03"));
        JsonNode wholeWindow = pageOf(owner, params("dueFrom", "2025-07-01", "dueTo", "2025-07-03"));

        // then
        assertThat(titles(firstDay)).containsExactlyInAnyOrder("Punkt", "Cały dzień");
        assertThat(titles(secondDay)).containsExactlyInAnyOrder("Zakres dni", "Zakres czasu");
        assertThat(titles(thirdDay)).isEmpty();
        assertThat(titles(wholeWindow)).containsExactlyInAnyOrder("Punkt", "Cały dzień", "Zakres czasu", "Zakres dni");
    }

    @Test
    void filtersAcrossTheDaylightSavingChange() throws Exception {
        // given
        Person owner = person("task-deadline-" + UUID.randomUUID());
        createTask(owner, "Cały dzień", "startDate", "2025-10-26");
        createTask(owner, "Nakładka", "startAt", "2025-10-26T02:30");

        // when
        JsonNode foldDay = pageOf(owner, params("dueFrom", "2025-10-26", "dueTo", "2025-10-26"));
        JsonNode nextDay = pageOf(owner, params("dueFrom", "2025-10-27", "dueTo", "2025-10-27"));

        // then
        assertThat(titles(foldDay)).containsExactlyInAnyOrder("Cały dzień", "Nakładka");
        assertThat(titles(nextDay)).isEmpty();
    }

    @Test
    void putsAWholeDayTaskOnItsCalendarDayWithoutConvertingZones() throws Exception {
        // given
        Person owner = person("task-due-day-" + UUID.randomUUID());
        profileService().setTimeZone(owner.id(), NEW_YORK);
        JsonNode single = createTask(owner, "Cały dzień", "startDate", "2025-07-01");
        JsonNode range =
                createTask(owner, "Koniec zakresu", "startDate", "2025-06-30", "endDateExclusive", "2025-07-02");
        UUID singleId = idOf(single);
        UUID rangeId = idOf(range);
        MvcResult zonedSingle =
                perform(putTask(owner, singleId, "Cały dzień", "startDate", "2025-07-01", "zone", KIRITIMATI));
        MvcResult zonedRange = perform(putTask(
                owner,
                rangeId,
                "Koniec zakresu",
                "startDate",
                "2025-06-30",
                "endDateExclusive",
                "2025-07-02",
                "zone",
                KIRITIMATI));

        // when
        JsonNode previousDay = pageOf(owner, params("dueFrom", "2025-06-30", "dueTo", "2025-06-30"));
        JsonNode dueDay = pageOf(owner, params("dueFrom", "2025-07-01", "dueTo", "2025-07-01"));
        JsonNode nextDay = pageOf(owner, params("dueFrom", "2025-07-02", "dueTo", "2025-07-02"));

        // then
        String singleDueDay =
                MAPPER.readTree(bodyOf(zonedSingle)).path("dueDay").asString();
        String rangeDueDay = MAPPER.readTree(bodyOf(zonedRange)).path("dueDay").asString();
        assertThat(statusOf(zonedSingle)).isEqualTo(200);
        assertThat(statusOf(zonedRange)).isEqualTo(200);
        assertThat(singleDueDay).isEqualTo("2025-07-01");
        assertThat(rangeDueDay).isEqualTo("2025-07-01");
        assertThat(titles(previousDay)).isEmpty();
        assertThat(titles(dueDay)).containsExactlyInAnyOrder("Cały dzień", "Koniec zakresu");
        assertThat(titles(nextDay)).isEmpty();
    }

    @Test
    void usesTheEffectiveZoneForTheTimedDueDayAndTheFilter() throws Exception {
        // given
        Person owner = person("task-due-day-" + UUID.randomUUID());
        profileService().setTimeZone(owner.id(), "Europe/Warsaw");
        JsonNode beforeMidnight = createTask(owner, "Przed północą w Warszawie", "startAt", "2025-06-30T17:00");
        JsonNode afterMidnight = createTask(owner, "Po północy w Warszawie", "startAt", "2025-06-30T21:00");

        // when
        MockHttpServletRequestBuilder beforeRequest = putTask(
                owner,
                idOf(beforeMidnight),
                "Przed północą w Warszawie",
                "startAt",
                "2025-06-30T17:00",
                "zone",
                NEW_YORK);
        MockHttpServletRequestBuilder afterRequest = putTask(
                owner, idOf(afterMidnight), "Po północy w Warszawie", "startAt", "2025-06-30T21:00", "zone", NEW_YORK);
        MvcResult movedBefore = perform(beforeRequest);
        MvcResult movedAfter = perform(afterRequest);
        JsonNode firstDay = pageOf(owner, params("dueFrom", "2025-06-30", "dueTo", "2025-06-30"));
        JsonNode secondDay = pageOf(owner, params("dueFrom", "2025-07-01", "dueTo", "2025-07-01"));

        // then
        String beforeDueDay =
                MAPPER.readTree(bodyOf(movedBefore)).path("dueDay").asString();
        String afterDueDay = MAPPER.readTree(bodyOf(movedAfter)).path("dueDay").asString();
        String firstListedDay = firstDay.path("items").get(0).path("dueDay").asString();
        String secondListedDay = secondDay.path("items").get(0).path("dueDay").asString();
        assertThat(statusOf(movedBefore)).isEqualTo(200);
        assertThat(statusOf(movedAfter)).isEqualTo(200);
        assertThat(beforeDueDay).isEqualTo("2025-06-30");
        assertThat(afterDueDay).isEqualTo("2025-07-01");
        assertThat(titles(firstDay)).containsExactly("Przed północą w Warszawie");
        assertThat(titles(secondDay)).containsExactly("Po północy w Warszawie");
        assertThat(firstListedDay).isEqualTo("2025-06-30");
        assertThat(secondListedDay).isEqualTo("2025-07-01");
    }

    @Test
    void takesTheDueDayOfATimedRangeFromItsEnd() throws Exception {
        // given
        Person owner = person("task-due-day-" + UUID.randomUUID());
        profileService().setTimeZone(owner.id(), "Europe/Warsaw");
        JsonNode range = createTask(owner, "Zakres czasu", "startAt", "2025-06-30T23:00", "endAt", "2025-07-01T01:00");

        // when
        JsonNode startDay = pageOf(owner, params("dueFrom", "2025-06-30", "dueTo", "2025-06-30"));
        JsonNode endDay = pageOf(owner, params("dueFrom", "2025-07-01", "dueTo", "2025-07-01"));

        // then
        String rangeDueDay = range.path("dueDay").asString();
        assertThat(rangeDueDay).isEqualTo("2025-07-01");
        assertThat(titles(startDay)).isEmpty();
        assertThat(titles(endDay)).containsExactly("Zakres czasu");
    }

    @Test
    void rejectsADeadlineWindowWiderThan366DaysOrReversed() throws Exception {
        // given
        Person owner = person("task-deadline-" + UUID.randomUUID());
        MockHttpServletRequestBuilder atLimit = get(TASKS_PATH)
                .param("dueFrom", "2025-01-01")
                .param("dueTo", "2026-01-01")
                .with(login(owner));
        MockHttpServletRequestBuilder overLimit = get(TASKS_PATH)
                .param("dueFrom", "2025-01-01")
                .param("dueTo", "2026-01-02")
                .with(login(owner));
        MockHttpServletRequestBuilder reversed = get(TASKS_PATH)
                .param("dueFrom", "2025-07-02")
                .param("dueTo", "2025-07-01")
                .with(login(owner));

        // when
        MvcResult atLimitResult = perform(atLimit);
        MvcResult overLimitResult = perform(overLimit);
        MvcResult reversedResult = perform(reversed);

        // then
        assertThat(statusOf(atLimitResult)).isEqualTo(200);
        assertThat(statusOf(overLimitResult)).isEqualTo(400);
        assertThat(statusOf(reversedResult)).isEqualTo(400);
        assertThat(codeOf(overLimitResult)).isEqualTo(TaskError.INVALID_TASK_FILTER.getCode());
        assertThat(codeOf(reversedResult)).isEqualTo(TaskError.INVALID_TASK_FILTER.getCode());
    }

    @Test
    void usesTheEffectiveZoneOfThePersonForTheDeadlineWindow() throws Exception {
        // given
        Person owner = person("task-deadline-" + UUID.randomUUID());
        JsonNode created = createTask(owner, "Punkt", "startAt", "2025-07-01T00:30");
        UUID id = idOf(created);

        // when
        profileService().setTimeZone(owner.id(), NEW_YORK);
        JsonNode inNewYork = pageOf(owner, params("dueFrom", "2025-07-01", "dueTo", "2025-07-01"));
        profileService().resetTimeZone(owner.id());
        JsonNode inWarsaw = pageOf(owner, params("dueFrom", "2025-07-01", "dueTo", "2025-07-01"));

        // then
        JsonNode found = inWarsaw.path("items").get(0);
        String foundId = found.path("id").asString();
        assertThat(titles(inNewYork)).isEmpty();
        assertThat(titles(inWarsaw)).containsExactly("Punkt");
        assertThat(foundId).isEqualTo(id.toString());
    }

    @Test
    void filtersCompletedTasksByTheDayOfCompletionInTheEffectiveZone() throws Exception {
        // given
        Person owner = person("task-completed-" + UUID.randomUUID());
        Person other = person("task-completed-" + UUID.randomUUID());
        profileService().setTimeZone(owner.id(), "Europe/Warsaw");
        TestClock clock = bean(TestClock.class);
        Task firstHour = taskOf(owner, "Przed zmianą czasu", TaskPriority.NONE, null);
        Task lastHour = taskOf(owner, "Po zmianie czasu", TaskPriority.NONE, null);
        Task nextDay = taskOf(owner, "Następny dzień", TaskPriority.NONE, null);
        Task foreign = taskOf(other, "Cudze ukończone", TaskPriority.NONE, null);

        // when
        clock.pinAt(Instant.parse("2025-10-25T22:30:00Z"));
        taskService().complete(owner.id(), firstHour.id());
        clock.pinAt(Instant.parse("2025-10-26T22:30:00Z"));
        taskService().complete(owner.id(), lastHour.id());
        clock.pinAt(Instant.parse("2025-10-27T10:00:00Z"));
        taskService().complete(owner.id(), nextDay.id());
        taskService().complete(other.id(), foreign.id());
        JsonNode theDay =
                pageOf(owner, params("state", "COMPLETED", "completedFrom", "2025-10-26", "completedTo", "2025-10-26"));
        JsonNode theNextDay =
                pageOf(owner, params("state", "COMPLETED", "completedFrom", "2025-10-27", "completedTo", "2025-10-27"));
        JsonNode fromOnly = pageOf(owner, params("state", "COMPLETED", "completedFrom", "2025-10-27"));
        JsonNode toOnly = pageOf(owner, params("state", "COMPLETED", "completedTo", "2025-10-26"));

        // then
        assertThat(titles(theDay)).containsExactlyInAnyOrder(firstHour.title(), lastHour.title());
        assertThat(longField(theDay, "totalElements")).isEqualTo(2L);
        assertThat(titles(theNextDay)).containsExactly(nextDay.title());
        assertThat(titles(fromOnly)).containsExactly(nextDay.title());
        assertThat(titles(toOnly)).containsExactlyInAnyOrder(firstHour.title(), lastHour.title());
    }

    @Test
    void rejectsACompletedWindowWiderThan366DaysOrReversed() throws Exception {
        // given
        Person owner = person("task-completed-" + UUID.randomUUID());
        MockHttpServletRequestBuilder overLimit = get(TASKS_PATH)
                .param("completedFrom", "2025-01-01")
                .param("completedTo", "2026-01-02")
                .with(login(owner));
        MockHttpServletRequestBuilder reversed = get(TASKS_PATH)
                .param("completedFrom", "2025-07-02")
                .param("completedTo", "2025-07-01")
                .with(login(owner));
        MockHttpServletRequestBuilder beforeRange =
                get(TASKS_PATH).param("completedFrom", "1999-12-31").with(login(owner));

        // when
        List<MvcResult> results = List.of(perform(overLimit), perform(reversed), perform(beforeRange));

        // then
        assertThat(results).allSatisfy(result -> {
            assertThat(statusOf(result)).isEqualTo(400);
            assertThat(codeOf(result)).isEqualTo(TaskError.INVALID_TASK_FILTER.getCode());
        });
    }

    @Test
    void filtersOnlyTasksOverdueAtReadTime() throws Exception {
        // given
        Person owner = person("task-overdue-" + UUID.randomUUID());
        TestClock clock = bean(TestClock.class);
        JsonNode point = createTask(owner, "Punkt", "startAt", "2025-07-01T09:00");
        createTask(owner, "Bez harmonogramu");
        createTask(owner, "Powtarzalne", "startDate", "2025-07-01", "recurrence", "DAILY");
        UUID id = idOf(point);

        // when
        clock.pinAt(Instant.parse("2025-07-01T06:59:59Z"));
        JsonNode before = pageOf(owner, params("overdue", "true"));
        clock.pinAt(Instant.parse("2025-07-01T07:00:00Z"));
        JsonNode atDeadline = pageOf(owner, params("overdue", "true"));
        taskService().complete(owner.id(), id);
        JsonNode completed = pageOf(owner, params("overdue", "true"));
        taskService().reopen(owner.id(), id);
        taskService().archive(owner.id(), id);
        JsonNode archived = pageOf(owner, params("overdue", "true"));

        // then
        JsonNode overdueItem = atDeadline.path("items").get(0);
        boolean overdue = overdueItem.path("overdue").asBoolean();
        assertThat(titles(before)).isEmpty();
        assertThat(titles(atDeadline)).containsExactly("Punkt");
        assertThat(overdue).isTrue();
        assertThat(titles(completed)).isEmpty();
        assertThat(titles(archived)).isEmpty();
    }

    @Test
    void storesTheExplicitRankOfEveryPriority() {
        // given
        Person owner = person("task-priority-" + UUID.randomUUID());

        // when
        for (TaskPriority priority : TaskPriority.values()) {
            Task task = taskOf(owner, "Priorytet " + priority, priority, null);
            int stored = jdbc().sql("select priority_rank from task where id = ?")
                    .param(task.id())
                    .query(Integer.class)
                    .single();

            // then
            assertThat(stored).as("rank of %s", priority).isEqualTo(priority.rank());
        }
    }

    @Test
    void sortsByEveryWhitelistedKeyAndDirection() throws Exception {
        // given
        Person owner = person("task-sort-" + UUID.randomUUID());
        Task zulu = taskOf(owner, "Zulu", TaskPriority.NONE, LocalDateTime.of(2025, 7, 3, 9, 0));
        Task alfa = taskOf(owner, "Alfa", TaskPriority.HIGH, LocalDateTime.of(2025, 7, 1, 9, 0));
        Task mike = taskOf(owner, "Mike", TaskPriority.MEDIUM, null);

        // when
        JsonNode createdAsc = pageOf(owner, params("sort", "createdAt,asc"));
        JsonNode createdDesc = pageOf(owner, params("sort", "createdAt,desc"));
        JsonNode titleAsc = pageOf(owner, params("sort", "title,asc"));
        JsonNode titleDesc = pageOf(owner, params("sort", "title,desc"));
        JsonNode priorityAsc = pageOf(owner, params("sort", "priority,asc"));
        JsonNode priorityDesc = pageOf(owner, params("sort", "priority,desc"));
        JsonNode deadlineAsc = pageOf(owner, params("sort", "deadline,asc"));
        JsonNode deadlineDesc = pageOf(owner, params("sort", "deadline,desc"));
        JsonNode defaultPage = pageOf(owner, Map.of());

        // then
        assertThat(titles(createdAsc)).containsExactly(zulu.title(), alfa.title(), mike.title());
        assertThat(titles(createdDesc)).containsExactly(mike.title(), alfa.title(), zulu.title());
        assertThat(titles(titleAsc)).containsExactly(alfa.title(), mike.title(), zulu.title());
        assertThat(titles(titleDesc)).containsExactly(zulu.title(), mike.title(), alfa.title());
        assertThat(titles(priorityAsc)).containsExactly(zulu.title(), mike.title(), alfa.title());
        assertThat(titles(priorityDesc)).containsExactly(alfa.title(), mike.title(), zulu.title());
        assertThat(titles(deadlineAsc)).containsExactly(alfa.title(), zulu.title(), mike.title());
        assertThat(titles(deadlineDesc)).containsExactly(zulu.title(), alfa.title(), mike.title());
        assertThat(titles(defaultPage)).containsExactly(alfa.title(), zulu.title(), mike.title());
    }

    @Test
    void sortsByTheManualPositionOfTheOpenTasks() throws Exception {
        // given
        Person owner = person("task-order-sort-" + UUID.randomUUID());
        Task first = taskOf(owner, "Pierwsze", TaskPriority.NONE, null);
        Task second = taskOf(owner, "Drugie", TaskPriority.NONE, null);
        Task third = taskOf(owner, "Trzecie", TaskPriority.NONE, null);
        TaskOrderService order = bean(TaskOrderService.class);

        // when
        order.move(owner.id(), third.id(), 1);
        JsonNode asc = pageOf(owner, params("sort", "position,asc"));
        JsonNode desc = pageOf(owner, params("sort", "position,desc"));

        // then
        assertThat(titles(asc)).containsExactly(third.title(), first.title(), second.title());
        assertThat(titles(desc)).containsExactly(second.title(), first.title(), third.title());
    }

    @Test
    void rejectsAnUnknownSortField() throws Exception {
        // given
        Person owner = person("task-sort-" + UUID.randomUUID());
        MockHttpServletRequestBuilder request =
                get(TASKS_PATH).param("sort", "unknown,asc").with(login(owner));

        // when
        MvcResult result = perform(request);

        // then
        assertThat(statusOf(result)).isEqualTo(400);
        assertThat(codeOf(result)).isEqualTo("invalid_sort");
    }

    @Test
    void pagesTheResultAndReportsTheTotals() throws Exception {
        // given
        Person owner = person("task-page-" + UUID.randomUUID());
        for (int index = 0; index < 5; index++) {
            taskOf(owner, "Zadanie-" + index, TaskPriority.NONE, null);
        }

        // when
        JsonNode first = pageOf(owner, params("size", "2", "page", "0"));
        JsonNode last = pageOf(owner, params("size", "2", "page", "2"));

        // then
        assertThat(titles(first)).hasSize(2);
        assertThat(longField(first, "totalElements")).isEqualTo(5L);
        assertThat(intField(first, "totalPages")).isEqualTo(3);
        assertThat(titles(last)).hasSize(1);
    }

    @Test
    void updatesTheStoredDeadlineWhenTheScheduleZoneOrRecurrenceChanges() throws Exception {
        // given
        Person owner = person("task-deadline-" + UUID.randomUUID());
        JsonNode created = createTask(owner, "Termin", "startAt", "2025-07-01T09:00");
        UUID id = idOf(created);
        MockHttpServletRequestBuilder rescheduled = putTask(owner, id, "Termin", "startAt", "2025-07-02T09:00");
        MockHttpServletRequestBuilder rezoned =
                putTask(owner, id, "Termin", "startAt", "2025-07-01T09:00", "zone", NEW_YORK);
        MockHttpServletRequestBuilder recurring =
                putTask(owner, id, "Termin", "startAt", "2025-07-01T09:00", "zone", NEW_YORK, "recurrence", "DAILY");
        MockHttpServletRequestBuilder plain =
                putTask(owner, id, "Termin", "startAt", "2025-07-01T09:00", "zone", NEW_YORK);

        // when
        @Nullable Instant initial = deadlineOf(id);
        MvcResult rescheduledResult = perform(rescheduled);
        @Nullable Instant moved = deadlineOf(id);
        MvcResult rezonedResult = perform(rezoned);
        @Nullable Instant zoned = deadlineOf(id);
        MvcResult recurringResult = perform(recurring);
        @Nullable Instant repeating = deadlineOf(id);
        MvcResult plainResult = perform(plain);
        @Nullable Instant restored = deadlineOf(id);

        // then
        assertThat(statusOf(rescheduledResult)).isEqualTo(200);
        assertThat(statusOf(rezonedResult)).isEqualTo(200);
        assertThat(statusOf(recurringResult)).isEqualTo(200);
        assertThat(statusOf(plainResult)).isEqualTo(200);

        // then
        assertThat(initial).isEqualTo(Instant.parse("2025-07-01T07:00:00Z"));
        assertThat(moved).isEqualTo(Instant.parse("2025-07-02T07:00:00Z"));
        assertThat(zoned).isEqualTo(Instant.parse("2025-07-01T13:00:00Z"));
        assertThat(repeating).isNull();
        assertThat(restored).isEqualTo(Instant.parse("2025-07-01T13:00:00Z"));
    }

    @Test
    void loadsTheTagsOfAWholePageInOneQuery() throws Exception {
        // given
        Person owner = person("task-tags-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Wspólny");
        UUID tagId = tag.id();
        for (int index = 0; index < MANY_TASKS; index++) {
            TaskDraft draft = new TaskDraft(
                    "Zadanie-" + index,
                    null,
                    TaskPriority.NONE,
                    null,
                    List.of(tagId),
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null);
            taskService().create(owner.id(), draft);
        }
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);

        // when
        counting.reset();
        JsonNode page = pageOf(owner, params("size", "100"));

        // then
        JsonNode firstItem = page.path("items").get(0);
        assertThat(titles(page)).hasSize(MANY_TASKS);
        assertThat(counting.selectCount("task_tag")).isEqualTo(1);
        assertThat(firstItem.path("tagIds")).hasSize(1);
    }

    @Test
    void anotherPersonsOrMissingListAndTagReturnAnEmptyPage() throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        TaskList foreignList = taskListOf(other, "Cudza");
        Tag foreignTag = tagOf(other, "Cudzy");
        String foreignListId = foreignList.id().toString();
        String foreignTagId = foreignTag.id().toString();
        createTask(other, "Cudze", "listId", foreignListId);
        createTask(other, "Cudze z tagiem", "tagIds", List.of(foreignTagId));
        String missing = UUID.randomUUID().toString();

        // when
        JsonNode listPage = pageOf(owner, params("listId", foreignListId));
        JsonNode tagPage = pageOf(owner, params("tagId", foreignTagId));
        JsonNode missingList = pageOf(owner, params("listId", missing));
        JsonNode missingTag = pageOf(owner, params("tagId", missing));

        // then
        assertThat(titles(listPage)).isEmpty();
        assertThat(titles(tagPage)).isEmpty();
        assertThat(titles(missingList)).isEmpty();
        assertThat(titles(missingTag)).isEmpty();
        assertThat(longField(listPage, "totalElements")).isZero();
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void logsARejectedFilterInDebugAndStaysSilentOnARead(CapturedOutput output) throws Exception {
        // given
        Person owner = person("task-filter-log-" + UUID.randomUUID());
        String personId = owner.id().value().toString();
        Logger logger = (Logger) LoggerFactory.getLogger(TaskListing.class);
        Level previous = logger.getLevel();
        logger.setLevel(Level.DEBUG);
        try {
            // when
            MockHttpServletRequestBuilder read = get(TASKS_PATH).with(login(owner));
            MvcResult accepted = perform(read);
            MockHttpServletRequestBuilder rejectedRequest =
                    get(TASKS_PATH).param("state", "NOPE").with(login(owner));
            MvcResult rejected = perform(rejectedRequest);

            // then
            assertThat(statusOf(accepted)).isEqualTo(200);
            assertThat(statusOf(rejected)).isEqualTo(400);
            List<String> filterLines = filterLines(output, personId);
            assertThat(filterLines).hasSize(1);
            assertThat(filterLines.getFirst()).contains("DEBUG", "state");
        } finally {
            logger.setLevel(previous);
        }
    }

    private static List<String> filterLines(CapturedOutput output, String personId) {
        return output.getOut()
                .lines()
                .filter(line -> line.contains("task filter") && line.contains(personId))
                .toList();
    }

    private JsonNode pageOf(Person owner, Map<String, String> params) throws Exception {
        MockHttpServletRequestBuilder request = get(TASKS_PATH).with(login(owner));
        params.forEach(request::param);
        MvcResult result = perform(request);
        assertThat(statusOf(result)).isEqualTo(200);
        return MAPPER.readTree(bodyOf(result));
    }

    private JsonNode createTask(Person owner, String title, Object... pairs) throws Exception {
        Map<String, Object> fields = task(title, pairs);
        String body = MAPPER.writeValueAsString(fields);
        MockHttpServletRequestBuilder request = post(TASKS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
        MvcResult result = perform(request);
        assertThat(statusOf(result)).isEqualTo(201);
        return MAPPER.readTree(bodyOf(result));
    }

    private MockHttpServletRequestBuilder putTask(Person owner, UUID id, String title, Object... pairs)
            throws Exception {
        Map<String, Object> fields = task(title, pairs);
        String body = MAPPER.writeValueAsString(fields);
        return put(TASKS_PATH + "/" + id)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private @Nullable Instant deadlineOf(UUID id) {
        return jdbc().sql("select deadline_at from task where id = ?")
                .param(id)
                .query(Timestamp.class)
                .optional()
                .map(Timestamp::toInstant)
                .orElse(null);
    }

    private static Map<String, Object> task(String title, Object... pairs) {
        Map<String, Object> fields = new LinkedHashMap<>();
        fields.put("title", title);
        for (int index = 0; index < pairs.length; index += 2) {
            fields.put((String) pairs[index], pairs[index + 1]);
        }
        return fields;
    }

    private static Map<String, String> params(String... pairs) {
        Map<String, String> params = new LinkedHashMap<>();
        for (int index = 0; index < pairs.length; index += 2) {
            params.put(pairs[index], pairs[index + 1]);
        }
        return params;
    }

    private static List<String> titles(JsonNode page) {
        List<String> titles = new ArrayList<>();
        for (JsonNode item : page.path("items")) {
            String title = item.path("title").asString();
            titles.add(title);
        }
        return titles;
    }

    private static UUID idOf(JsonNode task) {
        String id = task.path("id").asString();
        return UUID.fromString(id);
    }

    private static long longField(JsonNode node, String field) {
        return node.path(field).asLong();
    }

    private static int intField(JsonNode node, String field) {
        return node.path(field).asInt();
    }

    private static String codeOf(MvcResult result) throws Exception {
        JsonNode body = MAPPER.readTree(bodyOf(result));
        return body.path("code").asString();
    }

    private Task taskOf(Person owner, String title, TaskPriority priority, @Nullable LocalDateTime startAt) {
        TaskDraft draft =
                new TaskDraft(title, null, priority, null, List.of(), null, null, startAt, null, null, null, null);
        return taskService().create(owner.id(), draft);
    }

    private TaskList taskListOf(Person owner, String name) {
        return taskListService().create(owner.id(), new TaskListDraft(name));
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

    private ProfileService profileService() {
        return bean(ProfileService.class);
    }
}
