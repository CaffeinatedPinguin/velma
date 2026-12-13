package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.identity.profile.ProfileService;
import dev.velma.tasks.internal.TaskReminderTask;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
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
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class TaskRecurrenceIntegrationTest extends SecurityIntegrationTest {

    private static final String TASKS_PATH = "/api/v1/tasks";

    private static final String OCCURRENCES_PATH = TASKS_PATH + "/occurrences";

    private static final String TASK_PATH = TASKS_PATH + "/{id}";

    private static final String OCCURRENCE_STATUS_PATH = TASK_PATH + "/occurrences/{date}/status";

    private static final String WARSAW = "Europe/Warsaw";

    private static final String NEW_YORK = "America/New_York";

    private static final LocalDate ANCHOR = LocalDate.of(2025, 7, 1);

    private static final int WAIT_SECONDS = 30;

    private static final int PARALLEL_ROUNDS = 10;

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @AfterEach
    void clearClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void rejectsARecurrenceWithoutAScheduleOnCreateAndUpdate() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Json createFields = new Json();
        createFields.put("title", "Bez harmonogramu");
        createFields.put("recurrence", "DAILY");
        Task plain = taskOf(owner, "Zwykłe");
        Json updateFields = new Json();
        updateFields.put("title", "Zwykłe");
        updateFields.put("recurrence", "DAILY");
        String createBody = createFields.text();
        String updateBody = updateFields.text();

        // when
        MvcResult createResult = callPost(owner, createBody);
        MvcResult updateResult = callPut(owner, plain.id(), updateBody);

        // then
        JsonNode createJson = bodyJson(createResult);
        JsonNode updateJson = bodyJson(updateResult);
        assertStatus(createResult, 400);
        assertText(createJson, "code", TaskError.RECURRENCE_REQUIRES_SCHEDULE.getCode());
        assertPointer(createJson, "/recurrence");
        assertStatus(updateResult, 400);
        assertText(updateJson, "code", TaskError.RECURRENCE_REQUIRES_SCHEDULE.getCode());
        assertPointer(updateJson, "/recurrence");
    }

    @Test
    void rejectsARecurrenceOnAMultiDayRange() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Json allDayFields = new Json();
        allDayFields.put("title", "Zakres całodniowy");
        allDayFields.put("startDate", "2025-07-01");
        allDayFields.put("endDateExclusive", "2025-07-03");
        allDayFields.put("recurrence", "DAILY");
        Json timedFields = new Json();
        timedFields.put("title", "Zakres czasowy");
        timedFields.put("startAt", "2025-07-01T09:00");
        timedFields.put("endAt", "2025-07-02T10:00");
        timedFields.put("recurrence", "DAILY");
        String allDayBody = allDayFields.text();
        String timedBody = timedFields.text();

        // when
        MvcResult allDayResult = callPost(owner, allDayBody);
        MvcResult timedResult = callPost(owner, timedBody);

        // then
        JsonNode allDayJson = bodyJson(allDayResult);
        JsonNode timedJson = bodyJson(timedResult);
        assertStatus(allDayResult, 400);
        assertText(allDayJson, "code", TaskError.RECURRENCE_NOT_ALLOWED_FOR_MULTI_DAY_RANGE.getCode());
        assertPointer(allDayJson, "/recurrence");
        assertStatus(timedResult, 400);
        assertText(timedJson, "code", TaskError.RECURRENCE_NOT_ALLOWED_FOR_MULTI_DAY_RANGE.getCode());
        assertPointer(timedJson, "/recurrence");
    }

    @Test
    void rejectsWeekdaysAnchoredOnAWeekend() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Json fields = new Json();
        fields.put("title", "Weekend");
        fields.put("startDate", "2025-07-05");
        fields.put("recurrence", "WEEKDAYS");
        String body = fields.text();

        // when
        MvcResult result = callPost(owner, body);

        // then
        JsonNode response = bodyJson(result);
        assertStatus(result, 400);
        assertText(response, "code", TaskError.RECURRENCE_WEEKDAYS_ANCHOR_INVALID.getCode());
        assertPointer(response, "/recurrence");
    }

    @Test
    void storesTheRecurrenceAndRejectsAnIntervalField() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Json fields = new Json();
        fields.put("title", "Co tydzień");
        fields.put("startDate", "2025-07-01");
        fields.put("recurrence", "WEEKLY");
        String body = fields.text();
        Json intervalFields = new Json();
        intervalFields.put("title", "Z interwałem");
        intervalFields.put("startDate", "2025-07-01");
        intervalFields.put("recurrence", "WEEKLY");
        intervalFields.put("interval", 2);
        String intervalBody = intervalFields.text();

        // when
        JsonNode created = createTask(owner, body);
        UUID id = UUID.fromString(text(created, "id"));
        MvcResult intervalResult = callPost(owner, intervalBody);
        Json changedFields = new Json();
        changedFields.put("title", "Co miesiąc");
        changedFields.put("startDate", "2025-07-01");
        changedFields.put("recurrence", "MONTHLY");
        String changedBody = changedFields.text();
        MvcResult updatedResult = callPut(owner, id, changedBody);

        // then
        JsonNode intervalJson = bodyJson(intervalResult);
        JsonNode updated = bodyJson(updatedResult);
        assertText(created, "recurrence", "WEEKLY");
        assertStatus(intervalResult, 400);
        assertText(intervalJson, "code", "unknown_field");
        assertStatus(updatedResult, 200);
        assertText(updated, "recurrence", "MONTHLY");
    }

    @Test
    void listsTimedAndWholeDayOccurrencesAcrossTheDaylightSavingChange() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Json timedFields = new Json();
        timedFields.put("title", "Czas");
        timedFields.put("startAt", "2025-03-29T09:00");
        timedFields.put("recurrence", "DAILY");
        Json allDayFields = new Json();
        allDayFields.put("title", "Dzień");
        allDayFields.put("startDate", "2025-03-29");
        allDayFields.put("recurrence", "DAILY");
        Json plainFields = new Json();
        plainFields.put("title", "Bez powtarzania");
        plainFields.put("startDate", "2025-03-29");
        String timedBody = timedFields.text();
        String allDayBody = allDayFields.text();
        String plainBody = plainFields.text();

        // when
        JsonNode timed = createTask(owner, timedBody);
        JsonNode allDay = createTask(owner, allDayBody);
        createTask(owner, plainBody);
        MvcResult result = callList(owner, "2025-03-29", "2025-03-31");

        // then
        JsonNode occurrences = bodyJson(result);
        String timedId = text(timed, "id");
        String allDayId = text(allDay, "id");
        assertStatus(result, 200);
        assertThat(occurrences.size()).isEqualTo(6);
        List<String> order = new ArrayList<>();
        occurrences.forEach(item -> {
            String key =
                    item.path("taskId").asString() + "|" + item.path("date").asString();
            order.add(key);
        });
        assertThat(order)
                .containsExactly(
                        allDayId + "|2025-03-29",
                        timedId + "|2025-03-29",
                        allDayId + "|2025-03-30",
                        timedId + "|2025-03-30",
                        allDayId + "|2025-03-31",
                        timedId + "|2025-03-31");
        JsonNode allDayStart = occurrence(occurrences, allDayId, "2025-03-29");
        JsonNode allDayEnd = occurrence(occurrences, allDayId, "2025-03-30");
        JsonNode allDayStartValue = allDayStart.path("start");
        JsonNode allDayEndValue = allDayEnd.path("end");
        assertThat(allDayStartValue.isNull()).isTrue();
        assertThat(allDayEndValue.isNull()).isTrue();
        assertText(occurrence(occurrences, timedId, "2025-03-29"), "start", "2025-03-29T08:00:00Z");
        assertText(occurrence(occurrences, timedId, "2025-03-30"), "start", "2025-03-30T07:00:00Z");
        assertText(occurrence(occurrences, timedId, "2025-03-31"), "start", "2025-03-31T07:00:00Z");
        assertText(occurrence(occurrences, timedId, "2025-03-29"), "status", "OPEN");
        JsonNode timedOccurrence = occurrence(occurrences, timedId, "2025-03-29");
        String taskIdInResponse = timedOccurrence.path("taskId").asString();
        assertThat(taskIdInResponse).isEqualTo(timedId);
    }

    @Test
    void omitsTheOccurrencesOfAnArchivedSeriesAndBringsThemBackAfterRestore() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Task archived = dailyTaskOf(owner, "Zarchiwizowane");
        Task open = dailyTaskOf(owner, "Otwarte");
        String archivedId = archived.id().toString();
        String openId = open.id().toString();
        taskService().archive(owner.id(), archived.id());

        // when
        MvcResult archivedResult = callList(owner, ANCHOR.toString(), ANCHOR.toString());
        taskService().restore(owner.id(), archived.id());
        MvcResult restoredResult = callList(owner, ANCHOR.toString(), ANCHOR.toString());

        // then
        JsonNode archivedOccurrences = bodyJson(archivedResult);
        JsonNode restoredOccurrences = bodyJson(restoredResult);
        assertStatus(archivedResult, 200);
        assertThat(taskIds(archivedOccurrences)).containsExactly(openId);
        assertStatus(restoredResult, 200);
        assertThat(taskIds(restoredOccurrences)).containsExactlyInAnyOrder(openId, archivedId);
    }

    @Test
    void rejectsTheStatusChangesOfAnArchivedSeries() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Task task = dailyTaskOf(owner, "Zarchiwizowane");
        UUID id = task.id();
        taskOccurrenceService().setOccurrenceStatus(owner.id(), id, ANCHOR, OccurrenceStatus.COMPLETED);
        taskService().archive(owner.id(), id);

        // when
        MvcResult put = callPutStatus(owner, id, ANCHOR.toString(), "{\"status\":\"SKIPPED\"}");
        MvcResult delete = callDeleteStatus(owner, id, ANCHOR);

        // then
        assertStatus(put, 409);
        assertText(bodyJson(put), "code", TaskError.TASK_ARCHIVED.getCode());
        assertStatus(delete, 409);
        assertText(bodyJson(delete), "code", TaskError.TASK_ARCHIVED.getCode());
        Long statuses = statusCount(id);
        assertThat(statuses).isEqualTo(1L);
    }

    @Test
    void keepsTheEndOfASpanOccurrenceAtOrAfterItsStartAcrossTheSpringGap() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Json fields = new Json();
        fields.put("title", "Luka czasu");
        fields.put("startAt", "2025-03-29T02:45");
        fields.put("endAt", "2025-03-29T03:15");
        fields.put("recurrence", "DAILY");
        String body = fields.text();
        JsonNode created = createTask(owner, body);
        String id = text(created, "id");

        // when
        MvcResult result = callList(owner, "2025-03-29", "2025-03-30");

        // then
        JsonNode occurrences = bodyJson(result);
        assertStatus(result, 200);
        for (String date : List.of("2025-03-29", "2025-03-30")) {
            JsonNode item = occurrence(occurrences, id, date);
            String startValue = item.path("start").asString();
            String endValue = item.path("end").asString();
            Instant start = Instant.parse(startValue);
            Instant end = Instant.parse(endValue);
            assertThat(end).as("the end of %s", date).isAfterOrEqualTo(start);
        }
    }

    @Test
    void acceptsAWindowOf93DaysAndRejectsAwiderOrReversedOne() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Json fields = new Json();
        fields.put("title", "Codziennie");
        fields.put("startDate", "2025-01-01");
        fields.put("recurrence", "DAILY");
        String body = fields.text();
        createTask(owner, body);

        // when
        MvcResult atLimit = callList(owner, "2025-01-01", "2025-04-03");
        MvcResult overLimit = callList(owner, "2025-01-01", "2025-04-04");
        MvcResult reversed = callList(owner, "2025-04-03", "2025-01-01");

        // then
        assertStatus(atLimit, 200);
        JsonNode atLimitBody = bodyJson(atLimit);
        assertThat(atLimitBody.size()).isEqualTo(TaskOccurrenceService.MAX_OCCURRENCE_WINDOW_DAYS);
        assertStatus(overLimit, 400);
        assertText(bodyJson(overLimit), "code", TaskError.INVALID_OCCURRENCE_WINDOW.getCode());
        assertStatus(reversed, 400);
        assertText(bodyJson(reversed), "code", TaskError.INVALID_OCCURRENCE_WINDOW.getCode());
    }

    @Test
    void rejectsADateOutsideTheSeriesAndANonRecurringTask() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Json weeklyFields = new Json();
        weeklyFields.put("title", "Tydzień");
        weeklyFields.put("startDate", "2025-07-01");
        weeklyFields.put("recurrence", "WEEKLY");
        String weeklyBody = weeklyFields.text();
        JsonNode weekly = createTask(owner, weeklyBody);
        UUID weeklyId = UUID.fromString(text(weekly, "id"));
        Task plain = taskOf(owner, "Zwykłe");
        String outsideSeriesBody = "{\"status\":\"COMPLETED\"}";

        // when
        MvcResult outsideSeries = callPutStatus(owner, weeklyId, "2025-07-03", outsideSeriesBody);
        MvcResult notRecurring = callPutStatus(owner, plain.id(), "2025-07-01", outsideSeriesBody);
        MvcResult openStatus = callPutStatus(owner, weeklyId, "2025-07-01", "{\"status\":\"OPEN\"}");

        // then
        assertStatus(outsideSeries, 400);
        assertText(bodyJson(outsideSeries), "code", TaskError.OCCURRENCE_NOT_IN_SERIES.getCode());
        assertStatus(notRecurring, 400);
        assertText(bodyJson(notRecurring), "code", TaskError.TASK_NOT_RECURRING.getCode());
        assertStatus(openStatus, 400);
        assertText(bodyJson(openStatus), "code", TaskError.OCCURRENCE_STATUS_INVALID.getCode());
        assertPointer(bodyJson(openStatus), "/status");
    }

    @Test
    void settlesAFutureOccurrenceIdempotentlyAndClearsIt() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        TestClock clock = bean(TestClock.class);
        clock.pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        Json fields = new Json();
        fields.put("title", "Codziennie");
        fields.put("startDate", "2025-07-01");
        fields.put("recurrence", "DAILY");
        String body = fields.text();
        JsonNode created = createTask(owner, body);
        UUID id = UUID.fromString(text(created, "id"));
        String future = "2025-07-10";

        // when
        MvcResult completed = callPutStatus(owner, id, future, "{\"status\":\"COMPLETED\"}");
        MvcResult skipped = callPutStatus(owner, id, future, "{\"status\":\"SKIPPED\"}");
        Long rowsAfterBoth = statusCount(id);
        MvcResult cleared = callDeleteStatus(owner, id, LocalDate.parse(future));
        MvcResult clearedAgain = callDeleteStatus(owner, id, LocalDate.parse(future));

        // then
        assertStatus(completed, 200);
        assertText(bodyJson(completed), "status", "COMPLETED");
        assertText(bodyJson(completed), "date", future);
        assertStatus(skipped, 200);
        assertText(bodyJson(skipped), "status", "SKIPPED");
        assertThat(rowsAfterBoth).isEqualTo(1L);
        assertStatus(cleared, 204);
        assertStatus(clearedAgain, 204);
        assertThat(statusCount(id)).isZero();
    }

    @Test
    void keepsStatusesWhenOnlyTheTitleChangesAndClearsThemWhenTheSeriesChanges() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Task kept = dailyTaskOf(owner, "Zachowane");
        Task rescheduled = dailyTaskOf(owner, "Nowy termin");
        Task rezoned = timedTaskOf(owner, "Nowa strefa");
        Task rhythmChanged = dailyTaskOf(owner, "Nowy rytm");
        taskOccurrenceService().setOccurrenceStatus(owner.id(), kept.id(), ANCHOR, OccurrenceStatus.COMPLETED);
        taskOccurrenceService().setOccurrenceStatus(owner.id(), rescheduled.id(), ANCHOR, OccurrenceStatus.COMPLETED);
        taskOccurrenceService().setOccurrenceStatus(owner.id(), rezoned.id(), ANCHOR, OccurrenceStatus.COMPLETED);
        taskOccurrenceService().setOccurrenceStatus(owner.id(), rhythmChanged.id(), ANCHOR, OccurrenceStatus.COMPLETED);

        // when
        MvcResult keptUpdate = callPut(owner, kept.id(), succeedingBody("Zmieniony tytuł", "2025-07-01", "DAILY"));
        MvcResult rescheduledUpdate =
                callPut(owner, rescheduled.id(), succeedingBody("Nowy termin", "2025-07-02", "DAILY"));
        Json rezonedFields = new Json();
        rezonedFields.put("title", "Nowa strefa");
        rezonedFields.put("startAt", "2025-07-01T09:00");
        rezonedFields.put("zone", NEW_YORK);
        rezonedFields.put("recurrence", "DAILY");
        MvcResult rezonedUpdate = callPut(owner, rezoned.id(), rezonedFields.text());
        MvcResult rhythmUpdate =
                callPut(owner, rhythmChanged.id(), succeedingBody("Nowy rytm", "2025-07-01", "WEEKLY"));

        // then
        assertStatus(keptUpdate, 200);
        assertStatus(rescheduledUpdate, 200);
        assertStatus(rezonedUpdate, 200);
        assertStatus(rhythmUpdate, 200);
        Long keptStatuses = statusCount(kept.id());
        Long rescheduledStatuses = statusCount(rescheduled.id());
        Long rezonedStatuses = statusCount(rezoned.id());
        Long rhythmStatuses = statusCount(rhythmChanged.id());
        assertThat(keptStatuses).isEqualTo(1L);
        assertThat(rescheduledStatuses).isZero();
        assertThat(rezonedStatuses).isZero();
        assertThat(rhythmStatuses).isZero();
    }

    @Test
    void changingOnlyTheZoneCancelsPendingRemindersAndOccurrenceStatuses() throws Exception {
        // given
        Person owner = person("recurrence-zone-" + UUID.randomUUID());
        bean(TestClock.class).pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        String title = "Strefa " + UUID.randomUUID();
        List<Integer> reminders = List.of(60);
        bean(ProfileService.class).setTimeZone(owner.id(), WARSAW);
        Task task = bean(TaskService.class).create(owner.id(), timedDraftOf(title, reminders));
        UUID id = task.id();
        runReminders();
        assertThat(deliveryCount(id)).isPositive();
        taskOccurrenceService().setOccurrenceStatus(owner.id(), id, ANCHOR, OccurrenceStatus.COMPLETED);
        Json fields = timedBody(title, NEW_YORK, "DAILY");

        // when
        MvcResult updated = callPut(owner, id, fields.text());

        // then
        assertStatus(updated, 200);
        assertThat(deliveryCount(id)).isZero();
        assertThat(statusCount(id)).isZero();
        assertThat(reminderOffsetCount(id)).isEqualTo(1L);
        runReminders();
        assertThat(deliveryCount(id)).isEqualTo(30L);
        assertThat(fireAt(id, ANCHOR, 60)).isEqualTo(Instant.parse("2025-07-01T12:00:00Z"));
    }

    @Test
    void aStatusWriteRacingASeriesChangeLeavesNoStatusOutsideTheSeries() throws Exception {
        // given
        Person owner = person("recurrence-race-" + UUID.randomUUID());
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            for (int round = 0; round < PARALLEL_ROUNDS; round++) {
                String title = "Wyścig " + UUID.randomUUID();
                Task task = timedTaskOf(owner, title);
                UUID id = task.id();
                LocalDate removed = ANCHOR.plusDays(1);
                CountDownLatch ready = new CountDownLatch(2);
                CountDownLatch start = new CountDownLatch(1);

                // when both the occurrence write and the series change start together
                Callable<MvcResult> statusAction = () -> settleOccurrence(owner, id, removed);
                Callable<MvcResult> seriesAction = () -> changeToWeekly(owner, id, title);
                Future<MvcResult> status = executor.submit(gated(ready, start, statusAction));
                Future<MvcResult> series = executor.submit(gated(ready, start, seriesAction));
                assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
                start.countDown();
                MvcResult statusResult = status.get(WAIT_SECONDS, TimeUnit.SECONDS);
                MvcResult seriesResult = series.get(WAIT_SECONDS, TimeUnit.SECONDS);

                // then the series change wins or loses, but no status of the removed date survives
                assertStatus(seriesResult, 200);
                int statusCode = statusOf(statusResult);
                assertThat(statusCode).isIn(200, 400);
                if (statusCode == 400) {
                    assertText(bodyJson(statusResult), "code", TaskError.OCCURRENCE_NOT_IN_SERIES.getCode());
                }
                assertThat(statusCount(id)).isZero();
            }
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void deletingATaskCascadesItsOccurrenceStatuses() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Task task = dailyTaskOf(owner, "Do usunięcia");
        taskOccurrenceService().setOccurrenceStatus(owner.id(), task.id(), ANCHOR, OccurrenceStatus.SKIPPED);

        // when
        MvcResult deletion = callDelete(owner, task.id());

        // then
        assertStatus(deletion, 204);
        Long remaining = statusCount(task.id());
        assertThat(remaining).isZero();
    }

    @Test
    void anotherPersonsOrAMissingTaskAnswers404() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        Person other = person("recurrence-other-" + UUID.randomUUID());
        Task task = dailyTaskOf(owner, "Cudze");
        UUID missing = UUID.randomUUID();
        String body = "{\"status\":\"COMPLETED\"}";

        // when
        MvcResult foreignPut = callPutStatus(other, task.id(), ANCHOR.toString(), body);
        MvcResult foreignDelete = callDeleteStatus(other, task.id(), ANCHOR);
        MvcResult missingPut = callPutStatus(owner, missing, ANCHOR.toString(), body);
        MvcResult missingDelete = callDeleteStatus(owner, missing, ANCHOR);

        // then
        assertStatus(foreignPut, 404);
        assertStatus(foreignDelete, 404);
        assertStatus(missingPut, 404);
        assertStatus(missingDelete, 404);
        Long foreignStatuses = statusCount(task.id());
        assertThat(foreignStatuses).isZero();
    }

    @Test
    void marksOnlyOpenOccurrencesOverdueAndAtTheirDeadline() throws Exception {
        // given
        Person owner = person("recurrence-" + UUID.randomUUID());
        TestClock clock = bean(TestClock.class);
        Json allDayFields = new Json();
        allDayFields.put("title", "Cały dzień");
        allDayFields.put("startDate", "2025-07-01");
        allDayFields.put("recurrence", "DAILY");
        Json pointFields = new Json();
        pointFields.put("title", "Punkt");
        pointFields.put("startAt", "2025-07-01T09:00");
        pointFields.put("recurrence", "DAILY");
        Json spanFields = new Json();
        spanFields.put("title", "Zakres");
        spanFields.put("startAt", "2025-07-01T09:00");
        spanFields.put("endAt", "2025-07-01T10:30");
        spanFields.put("recurrence", "DAILY");
        String allDayBody = allDayFields.text();
        String pointBody = pointFields.text();
        String spanBody = spanFields.text();
        JsonNode allDay = createTask(owner, allDayBody);
        JsonNode point = createTask(owner, pointBody);
        JsonNode span = createTask(owner, spanBody);
        String allDayId = text(allDay, "id");
        String pointId = text(point, "id");
        String spanId = text(span, "id");

        // when
        clock.pinAt(Instant.parse("2025-07-01T06:59:59Z"));
        JsonNode before = listForOneDay(owner);
        clock.pinAt(Instant.parse("2025-07-01T07:00:00Z"));
        JsonNode atPointDeadline = listForOneDay(owner);
        clock.pinAt(Instant.parse("2025-07-01T08:30:00Z"));
        JsonNode atSpanDeadline = listForOneDay(owner);
        clock.pinAt(Instant.parse("2025-07-01T22:00:00Z"));
        JsonNode atAllDayDeadline = listForOneDay(owner);
        MvcResult settled =
                callPutStatus(owner, UUID.fromString(allDayId), ANCHOR.toString(), "{\"status\":\"COMPLETED\"}");
        JsonNode afterSettlement = listForOneDay(owner);

        // then
        assertOverdue(before, pointId, false);
        assertOverdue(before, spanId, false);
        assertOverdue(before, allDayId, false);
        assertOverdue(atPointDeadline, pointId, true);
        assertOverdue(atPointDeadline, spanId, false);
        assertOverdue(atPointDeadline, allDayId, false);
        assertOverdue(atSpanDeadline, spanId, true);
        assertOverdue(atSpanDeadline, allDayId, false);
        assertOverdue(atAllDayDeadline, allDayId, true);
        assertStatus(settled, 200);
        JsonNode settledAllDay = occurrence(afterSettlement, allDayId, ANCHOR.toString());
        assertText(settledAllDay, "status", "COMPLETED");
        assertOverdue(afterSettlement, allDayId, false);
    }

    private JsonNode listForOneDay(Person owner) throws Exception {
        MvcResult result = callList(owner, ANCHOR.toString(), ANCHOR.toString());
        assertStatus(result, 200);
        return bodyJson(result);
    }

    private static void assertOverdue(JsonNode occurrences, String taskId, boolean expected) {
        JsonNode occurrence = occurrence(occurrences, taskId, ANCHOR.toString());
        assertThat(occurrence).as(taskId).isNotNull();
        boolean overdue = occurrence.path("overdue").asBoolean();
        assertThat(overdue).as(taskId).isEqualTo(expected);
    }

    private Task dailyTaskOf(Person owner, String title) {
        TaskDraft draft = new TaskDraft(
                title,
                null,
                TaskPriority.NONE,
                null,
                List.of(),
                ANCHOR,
                null,
                null,
                null,
                null,
                Recurrence.DAILY,
                null);
        return taskService().create(owner.id(), draft);
    }

    private Task timedTaskOf(Person owner, String title) {
        TaskDraft draft = new TaskDraft(
                title,
                null,
                TaskPriority.NONE,
                null,
                List.of(),
                null,
                null,
                ANCHOR.atTime(9, 0),
                null,
                WARSAW,
                Recurrence.DAILY,
                null);
        return taskService().create(owner.id(), draft);
    }

    private Task taskOf(Person owner, String title) {
        TaskDraft draft = new TaskDraft(
                title, null, TaskPriority.NONE, null, List.of(), null, null, null, null, null, null, null);
        return taskService().create(owner.id(), draft);
    }

    private TaskService taskService() {
        return bean(TaskService.class);
    }

    private TaskOccurrenceService taskOccurrenceService() {
        return bean(TaskOccurrenceService.class);
    }

    private static String succeedingBody(String title, String startDate, String recurrence) throws Exception {
        Json fields = new Json();
        fields.put("title", title);
        fields.put("startDate", startDate);
        fields.put("recurrence", recurrence);
        return fields.text();
    }

    private static TaskDraft timedDraftOf(String title, List<Integer> reminders) {
        return new TaskDraft(
                title,
                null,
                TaskPriority.NONE,
                null,
                List.of(),
                null,
                null,
                ANCHOR.atTime(9, 0),
                null,
                null,
                Recurrence.DAILY,
                reminders);
    }

    private static Json timedBody(String title, String zone, String recurrence) {
        String startAt = ANCHOR.atTime(9, 0).toString();
        Json fields = new Json();
        fields.put("title", title);
        fields.put("startAt", startAt);
        fields.put("zone", zone);
        fields.put("recurrence", recurrence);
        fields.put("reminders", List.of(60));
        return fields;
    }

    private MvcResult settleOccurrence(Person owner, UUID taskId, LocalDate date) throws Exception {
        return callPutStatus(owner, taskId, date.toString(), "{\"status\":\"COMPLETED\"}");
    }

    private MvcResult changeToWeekly(Person owner, UUID taskId, String title) throws Exception {
        String body = timedBody(title, WARSAW, "WEEKLY").text();
        return callPut(owner, taskId, body);
    }

    private void runReminders() {
        bean(TaskReminderTask.class).run();
    }

    private long deliveryCount(UUID taskId) {
        return jdbc().sql("select count(*) from notification_delivery where deduplication_key like ?")
                .param(TaskReminders.taskPrefix(taskId) + "%")
                .query(Long.class)
                .single();
    }

    private long reminderOffsetCount(UUID taskId) {
        return jdbc().sql("select count(*) from task_reminder_offset where task_id = ?")
                .param(taskId)
                .query(Long.class)
                .single();
    }

    private Instant fireAt(UUID taskId, LocalDate date, int minutes) {
        OffsetDateTime fireAt = jdbc().sql("select fire_at from notification_delivery where deduplication_key = ?")
                .param(TaskReminders.deliveryKey(taskId, date, minutes))
                .query(OffsetDateTime.class)
                .single();
        return fireAt.toInstant();
    }

    private static <T> Callable<T> gated(CountDownLatch ready, CountDownLatch start, Callable<T> action) {
        return () -> {
            ready.countDown();
            start.await();
            return action.call();
        };
    }

    private Long statusCount(UUID taskId) {
        return jdbc().sql("select count(*) from task_occurrence_status where task_id = ?")
                .param(taskId)
                .query(Long.class)
                .single();
    }

    private JsonNode createTask(Person owner, String body) throws Exception {
        MvcResult result = callPost(owner, body);
        assertStatus(result, 201);
        return bodyJson(result);
    }

    private MvcResult callPost(Person owner, String body) throws Exception {
        return perform(postTask(owner, body));
    }

    private MvcResult callPut(Person owner, UUID id, String body) throws Exception {
        return perform(putTask(owner, id, body));
    }

    private MvcResult callDelete(Person owner, UUID id) throws Exception {
        return perform(deleteTask(owner, id));
    }

    private MvcResult callList(Person owner, String from, String to) throws Exception {
        return perform(listOccurrences(owner, from, to));
    }

    private MvcResult callPutStatus(Person owner, UUID id, String date, String body) throws Exception {
        return perform(putStatus(owner, id, date, body));
    }

    private MvcResult callDeleteStatus(Person owner, UUID id, LocalDate date) throws Exception {
        return perform(deleteStatus(owner, id, date));
    }

    private MockHttpServletRequestBuilder postTask(Person owner, String body) {
        return post(TASKS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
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

    private MockHttpServletRequestBuilder listOccurrences(Person owner, String from, String to) {
        return get(OCCURRENCES_PATH).param("from", from).param("to", to).with(login(owner));
    }

    private MockHttpServletRequestBuilder putStatus(Person owner, UUID id, String date, String body) {
        String path = OCCURRENCE_STATUS_PATH.replace("{id}", id.toString()).replace("{date}", date);
        return put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private MockHttpServletRequestBuilder deleteStatus(Person owner, UUID id, LocalDate date) {
        String path = OCCURRENCE_STATUS_PATH.replace("{id}", id.toString()).replace("{date}", date.toString());
        return delete(path).with(login(owner)).with(csrf());
    }

    private JsonNode bodyJson(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    private static List<String> taskIds(JsonNode occurrences) {
        List<String> ids = new ArrayList<>();
        for (JsonNode occurrence : occurrences) {
            String taskId = occurrence.path("taskId").asString();
            ids.add(taskId);
        }
        return ids;
    }

    private static JsonNode occurrence(JsonNode occurrences, String taskId, String date) {
        List<JsonNode> matches = new ArrayList<>();
        for (JsonNode occurrence : occurrences) {
            if (occurrence.path("taskId").asString().equals(taskId)
                    && occurrence.path("date").asString().equals(date)) {
                matches.add(occurrence);
            }
        }
        assertThat(matches).as("one occurrence of %s on %s", taskId, date).hasSize(1);
        return matches.getFirst();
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

    private static void assertPointer(JsonNode body, String expected) {
        String pointer = body.path("errors").get(0).path("pointer").asString();
        assertThat(pointer).isEqualTo(expected);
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
}
