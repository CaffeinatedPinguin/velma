package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.tags.Tag;
import dev.velma.tags.TagDraft;
import dev.velma.tags.TagService;
import dev.velma.tasks.internal.TaskReminderTask;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class TaskReminderIntegrationTest extends SecurityIntegrationTest {

    private static final String TASKS_PATH = "/api/v1/tasks";

    private static final String TASK_PATH = TASKS_PATH + "/{id}";

    private static final String COMPLETE_PATH = TASK_PATH + "/complete";

    private static final String REOPEN_PATH = TASK_PATH + "/reopen";

    private static final String ARCHIVE_PATH = TASK_PATH + "/archive";

    private static final String RESTORE_PATH = TASK_PATH + "/restore";

    private static final LocalDate POINT_DAY = LocalDate.of(2025, 7, 2);

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @AfterEach
    void clearClock() {
        clock().clearPin();
    }

    @Test
    void plansAPointReminderOnceAndSortsTheRemindersInTheResponse() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        Json fields = new Json();
        fields.put("title", "Punkt");
        fields.put("startAt", "2025-07-02T10:00");
        fields.put("reminders", List.of(120, 60));

        // when
        JsonNode created = createTask(owner, fields.text());
        UUID id = UUID.fromString(text(created, "id"));
        runReminders();
        runReminders();

        // then
        String shortKey = key(id, POINT_DAY, 60);
        String longKey = key(id, POINT_DAY, 120);
        assertThat(remindersOf(created)).containsExactly(60, 120);
        assertThat(reminderOffsetCount(id)).isEqualTo(2);
        assertThat(deliveryCount(id)).isEqualTo(2);
        assertThat(fireAt(shortKey)).isEqualTo(Instant.parse("2025-07-02T07:00:00Z"));
        assertThat(fireAt(longKey)).isEqualTo(Instant.parse("2025-07-02T06:00:00Z"));
        assertThat(status(shortKey)).isEqualTo("PENDING");
        assertThat(messageKey(shortKey)).isEqualTo(TaskReminders.MESSAGE_KEY);
        assertThat(relativeUrl(shortKey)).isEqualTo("/tasks/" + id);
        UUID ownerId = owner.id().value();
        assertThat(personOf(shortKey)).isEqualTo(ownerId);
        assertThat(parameter(shortKey, "title")).isEqualTo("Punkt");
        assertThat(parameter(shortKey, "minutes")).isEqualTo("60");
        assertThat(parameter(shortKey, "deadline")).isEqualTo("2025-07-02 10:00");
    }

    @Test
    void plansAWholeDayReminderBeforeNineInTheTaskZone() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        Json fields = new Json();
        fields.put("title", "Dzień");
        fields.put("startDate", POINT_DAY.toString());
        fields.put("reminders", List.of(60));

        // when
        JsonNode created = createTask(owner, fields.text());
        UUID id = UUID.fromString(text(created, "id"));
        runReminders();

        // then
        String key = key(id, POINT_DAY, 60);
        assertThat(deliveryCount(id)).isEqualTo(1);
        assertThat(fireAt(key)).isEqualTo(Instant.parse("2025-07-02T06:00:00Z"));
        assertThat(parameter(key, "deadline")).isEqualTo("2025-07-02 09:00");
    }

    @Test
    void keepsADayReminderAtTwentyFourHoursAcrossTheDaylightSavingChange() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-03-28T00:00:00Z"));
        Json fields = new Json();
        fields.put("title", "Zmiana czasu");
        fields.put("startAt", "2025-03-30T03:00");
        fields.put("reminders", List.of(1_440));

        // when
        JsonNode created = createTask(owner, fields.text());
        UUID id = UUID.fromString(text(created, "id"));
        runReminders();

        // then
        String key = key(id, LocalDate.of(2025, 3, 30), 1_440);
        assertThat(fireAt(key)).isEqualTo(Instant.parse("2025-03-29T01:00:00Z"));
    }

    @Test
    void rejectsInvalidRemindersAndSchedulesThatCannotCarryThem() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        Json zero = new Json();
        zero.put("title", "Zero");
        zero.put("reminders", List.of(0));
        Json duplicate = new Json();
        duplicate.put("title", "Duplikat");
        duplicate.put("startDate", POINT_DAY.toString());
        duplicate.put("reminders", List.of(60, 60));
        Json nullValue = new Json();
        nullValue.put("title", "Null");
        nullValue.put("startDate", POINT_DAY.toString());
        nullValue.put("reminders", Arrays.asList(60, null));
        Json withoutSchedule = new Json();
        withoutSchedule.put("title", "Bez harmonogramu");
        withoutSchedule.put("reminders", List.of(60));
        Json range = new Json();
        String rangeEnd = POINT_DAY.plusDays(2).toString();
        range.put("title", "Zakres");
        range.put("startDate", POINT_DAY.toString());
        range.put("endDateExclusive", rangeEnd);
        range.put("reminders", List.of(60));

        // when
        MvcResult zeroResult = callPost(owner, zero.text());
        MvcResult duplicateResult = callPost(owner, duplicate.text());
        MvcResult nullResult = callPost(owner, nullValue.text());
        MvcResult withoutScheduleResult = callPost(owner, withoutSchedule.text());
        MvcResult rangeResult = callPost(owner, range.text());

        // then
        assertRejected(zeroResult, TaskError.INVALID_REMINDER);
        assertRejected(duplicateResult, TaskError.INVALID_REMINDER);
        assertRejected(nullResult, TaskError.INVALID_REMINDER);
        assertRejected(withoutScheduleResult, TaskError.REMINDER_REQUIRES_SCHEDULE);
        assertRejected(rangeResult, TaskError.REMINDER_NOT_ALLOWED_FOR_RANGE);
    }

    @Test
    void rejectsClearingTheScheduleWhileRemindersRemain() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        Json createFields = new Json();
        createFields.put("title", "Punkt");
        createFields.put("startAt", "2025-07-02T10:00");
        createFields.put("reminders", List.of(60));
        Json updateFields = new Json();
        updateFields.put("title", "Punkt");
        updateFields.put("reminders", List.of(60));
        JsonNode created = createTask(owner, createFields.text());
        UUID id = UUID.fromString(text(created, "id"));

        // when
        MvcResult result = callPut(owner, id, updateFields.text());

        // then
        assertRejected(result, TaskError.REMINDER_REQUIRES_SCHEDULE);
    }

    @Test
    void plansOneReminderPerOpenOccurrenceAndSkipsASettledOne() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        Json fields = new Json();
        fields.put("title", "Codziennie");
        fields.put("startDate", "2025-07-01");
        fields.put("recurrence", "DAILY");
        fields.put("reminders", List.of(60));
        JsonNode created = createTask(owner, fields.text());
        UUID id = UUID.fromString(text(created, "id"));
        TaskOccurrenceService occurrences = bean(TaskOccurrenceService.class);
        occurrences.setOccurrenceStatus(owner.id(), id, LocalDate.of(2025, 7, 3), OccurrenceStatus.COMPLETED);

        // when
        runReminders();

        // then
        String secondKey = key(id, LocalDate.of(2025, 7, 2), 60);
        String skippedKey = key(id, LocalDate.of(2025, 7, 3), 60);
        String lateKey = key(id, LocalDate.of(2025, 7, 30), 60);
        assertThat(deliveryCount(id)).isEqualTo(29);
        assertThat(exists(secondKey)).isTrue();
        assertThat(exists(skippedKey)).isFalse();
        assertThat(exists(lateKey)).isTrue();
        occurrences.clearOccurrenceStatus(owner.id(), id, LocalDate.of(2025, 7, 3));
        runReminders();
        assertThat(deliveryCount(id)).isEqualTo(30);
        assertThat(exists(skippedKey)).isTrue();
    }

    @Test
    void completionAndArchiveCancelPendingRemindersAndReopenRestoresThem() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        UUID id = pointTask(owner, "2025-07-02T10:00", List.of(60));
        runReminders();
        assertThat(deliveryCount(id)).isEqualTo(1);

        // when
        MvcResult completed = callState(owner, id, COMPLETE_PATH);
        long afterComplete = deliveryCount(id);
        MvcResult reopened = callState(owner, id, REOPEN_PATH);
        long afterReopen = deliveryCount(id);
        runReminders();
        long afterReopenRun = deliveryCount(id);
        MvcResult archived = callState(owner, id, ARCHIVE_PATH);
        long afterArchive = deliveryCount(id);
        MvcResult restored = callState(owner, id, RESTORE_PATH);
        long afterRestore = deliveryCount(id);
        runReminders();

        // then
        assertStatus(completed, 200);
        assertThat(afterComplete).isZero();
        assertStatus(reopened, 200);
        assertThat(afterReopen).isZero();
        assertThat(afterReopenRun).isEqualTo(1);
        assertStatus(archived, 200);
        assertThat(afterArchive).isZero();
        assertStatus(restored, 200);
        assertThat(afterRestore).isZero();
        assertThat(deliveryCount(id)).isEqualTo(1);
    }

    @Test
    void changingTheReminderListCancelsPendingDeliveriesAndTheNextRunAddsTheNewValue() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        UUID id = pointTask(owner, "2025-07-02T10:00", List.of(60));
        runReminders();
        assertThat(deliveryCount(id)).isEqualTo(1);
        Json fields = new Json();
        fields.put("title", "Punkt");
        fields.put("startAt", "2025-07-02T10:00");
        fields.put("reminders", List.of(120));

        // when
        MvcResult updated = callPut(owner, id, fields.text());
        long afterUpdate = deliveryCount(id);
        runReminders();

        // then
        assertStatus(updated, 200);
        assertThat(afterUpdate).isZero();
        assertThat(deliveryCount(id)).isEqualTo(1);
        String oldKey = key(id, POINT_DAY, 60);
        String newKey = key(id, POINT_DAY, 120);
        assertThat(exists(oldKey)).isFalse();
        assertThat(exists(newKey)).isTrue();
    }

    @Test
    void changingTheScheduleCancelsEvenSentDeliveriesAndSchedulesTheNewTime() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        UUID id = pointTask(owner, "2025-07-02T10:00", List.of(60));
        runReminders();
        String key = key(id, POINT_DAY, 60);
        markSent(key);
        Json fields = new Json();
        fields.put("title", "Punkt");
        fields.put("startAt", "2025-07-02T11:00");
        fields.put("reminders", List.of(60));

        // when
        MvcResult updated = callPut(owner, id, fields.text());
        long afterUpdate = deliveryCount(id);
        runReminders();

        // then
        assertStatus(updated, 200);
        assertThat(afterUpdate).isZero();
        assertThat(deliveryCount(id)).isEqualTo(1);
        assertThat(status(key)).isEqualTo("PENDING");
        assertThat(fireAt(key)).isEqualTo(Instant.parse("2025-07-02T08:00:00Z"));
    }

    @Test
    void deletingATaskCancelsItsPendingReminders() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        UUID id = pointTask(owner, "2025-07-02T10:00", List.of(60));
        runReminders();
        assertThat(deliveryCount(id)).isEqualTo(1);

        // when
        MvcResult deletion = callDelete(owner, id);

        // then
        assertStatus(deletion, 204);
        assertThat(deliveryCount(id)).isZero();
        assertThat(reminderOffsetCount(id)).isZero();
    }

    @Test
    void plansOnlyMomentsInsideTheConfiguredWindow() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T12:00:00Z"));
        UUID tooOld = pointTask(owner, "2025-07-01T13:00", List.of(120));
        UUID inWindow = pointTask(owner, "2025-07-01T14:30", List.of(60));
        UUID tooFar = pointTask(owner, "2025-08-01T12:00", List.of(60));

        // when
        runReminders();

        // then
        assertThat(deliveryCount(tooOld)).isZero();
        assertThat(deliveryCount(inWindow)).isEqualTo(1);
        assertThat(deliveryCount(tooFar)).isZero();
    }

    @Test
    void plansAnOccurrenceBeyondTheWindowEndWhoseReminderFiresInsideTheWindow() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        Json fields = new Json();
        fields.put("title", "Seria");
        fields.put("startDate", "2025-07-01");
        fields.put("recurrence", "DAILY");
        fields.put("reminders", List.of(1_920));
        JsonNode created = createTask(owner, fields.text());
        UUID id = UUID.fromString(text(created, "id"));

        // when
        runReminders();

        // then
        String outsideKey = key(id, LocalDate.of(2025, 8, 1), 1_920);
        assertThat(exists(outsideKey)).isTrue();
        assertThat(fireAt(outsideKey)).isEqualTo(Instant.parse("2025-07-30T23:00:00Z"));
    }

    @Test
    void skipsASettledOccurrenceBeyondTheWindowEnd() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        Json fields = new Json();
        fields.put("title", "Seria");
        fields.put("startDate", "2025-07-01");
        fields.put("recurrence", "DAILY");
        fields.put("reminders", List.of(4_800));
        JsonNode created = createTask(owner, fields.text());
        UUID id = UUID.fromString(text(created, "id"));
        LocalDate settled = LocalDate.of(2025, 8, 3);
        bean(TaskOccurrenceService.class).setOccurrenceStatus(owner.id(), id, settled, OccurrenceStatus.COMPLETED);

        // when
        runReminders();

        // then
        LocalDate previous = settled.minusDays(1);
        String settledKey = key(id, settled, 4_800);
        String openKey = key(id, previous, 4_800);
        assertThat(exists(settledKey)).isFalse();
        assertThat(exists(openKey)).isTrue();
    }

    @Test
    void editingOnlyTheTitleKeepsTheReminderRows() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        UUID id = pointTask(owner, "2025-07-02T10:00", List.of(60, 120));
        UUID storedRow = reminderRowId(id, 60);
        Json fields = new Json();
        fields.put("title", "Inny tytuł");
        fields.put("startAt", "2025-07-02T10:00");
        fields.put("reminders", List.of(60, 120));

        // when
        MvcResult updated = callPut(owner, id, fields.text());

        // then
        assertStatus(updated, 200);
        assertThat(reminderRowId(id, 60)).isEqualTo(storedRow);
        assertThat(reminderOffsetCount(id)).isEqualTo(2);
    }

    @Test
    void creatingATaskWithoutRemindersStoresNoReminderRows() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        Json fields = new Json();
        fields.put("title", "Bez przypomnień");
        fields.put("startAt", "2025-07-02T10:00");

        // when
        JsonNode created = createTask(owner, fields.text());

        // then
        UUID createdId = UUID.fromString(text(created, "id"));
        long reminderRows = reminderOffsetCount(createdId);
        assertThat(reminderRows).isZero();
    }

    @Test
    void deliversOnlyToTheOwnerAndKeepsAnotherPersonsTitleOut() throws Exception {
        // given
        Person owner = person("reminder-owner-" + UUID.randomUUID());
        Person other = person("reminder-other-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        String ownerTitle = "Właściciel " + UUID.randomUUID();
        String otherTitle = "Cudzy " + UUID.randomUUID();
        UUID ownerTask = pointTaskOf(owner, ownerTitle, "2025-07-02T10:00", List.of(60));
        pointTaskOf(other, otherTitle, "2025-07-02T10:00", List.of(60));

        // when
        runReminders();

        // then
        String ownerKey = key(ownerTask, POINT_DAY, 60);
        UUID ownerId = owner.id().value();
        UUID deliveryOwner = personOf(ownerKey);
        assertThat(deliveryOwner).isEqualTo(ownerId);
        assertThat(parameter(ownerKey, "title")).isEqualTo(ownerTitle);
        long leakedOtherTitle = jdbc().sql("""
                        select count(*)
                        from notification_delivery_parameter parameter
                        join notification_delivery delivery on delivery.id = parameter.delivery_id
                        where delivery.person_id = ? and parameter.parameter_value = ?
                        """)
                .param(ownerId)
                .param(otherTitle)
                .query(Long.class)
                .single();
        assertThat(leakedOtherTitle).isZero();
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void logsThePlannedCountAndTheCancellationWithoutTitles(CapturedOutput output) throws Exception {
        // given
        Person owner = person("reminder-log-" + UUID.randomUUID());
        String title = "Tajny tytuł " + UUID.randomUUID();
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        UUID id = pointTaskOf(owner, title, "2025-07-02T10:00", List.of(60));

        // when
        runReminders();
        MvcResult completed = callState(owner, id, COMPLETE_PATH);

        // then
        assertStatus(completed, 200);
        boolean runLogged = output.getOut()
                .lines()
                .anyMatch(line -> line.contains("Scheduled ") && line.contains(" task reminder delivery attempts."));
        boolean cancellationLogged = output.getOut()
                .lines()
                .anyMatch(line -> line.contains(id.toString()) && line.contains("Cancelled 1 reminder deliveries"));
        assertThat(runLogged).isTrue();
        assertThat(cancellationLogged).isTrue();
        assertThat(output.getOut()).doesNotContain(title);
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void aRepeatedRunCountsTheDeduplicatedAttempts(CapturedOutput output) throws Exception {
        // given
        Person owner = person("reminder-log-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        UUID id = pointTask(owner, "2025-07-02T10:00", List.of(60));

        // when
        runReminders();
        runReminders();

        // then
        List<String> summaries = output.getOut()
                .lines()
                .filter(line -> line.contains(" task reminder delivery attempts."))
                .toList();
        assertThat(summaries).hasSize(2);
        int firstAttempts = attemptsOf(summaries.getFirst());
        int lastAttempts = attemptsOf(summaries.getLast());
        assertThat(firstAttempts).isPositive().isEqualTo(lastAttempts);
        String reminderKey = key(id, POINT_DAY, 60);
        assertThat(exists(reminderKey)).isTrue();
    }

    private static int attemptsOf(String summary) {
        String marker = "Scheduled ";
        int start = summary.indexOf(marker) + marker.length();
        int end = summary.indexOf(" task reminder delivery attempts.", start);
        return Integer.parseInt(summary.substring(start, end));
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void logsARejectedReminderAtDebugWithThePersonAndCode(CapturedOutput output) throws Exception {
        // given
        Person owner = person("reminder-log-" + UUID.randomUUID());
        String title = "Tajny tytuł " + UUID.randomUUID();
        Json fields = new Json();
        fields.put("title", title);
        fields.put("startDate", POINT_DAY.toString());
        fields.put("reminders", List.of(0));

        // when
        MvcResult result = callPost(owner, fields.text());

        // then
        assertStatus(result, 400);
        String personId = owner.id().value().toString();
        String code = TaskError.INVALID_REMINDER.getCode();
        boolean rejectionLogged =
                output.getOut().lines().anyMatch(line -> line.contains(personId) && line.contains(code));
        assertThat(rejectionLogged).isTrue();
        assertThat(output.getOut()).doesNotContain(title);
    }

    @Test
    void rejectsMoreThanTenReminderValues() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        Json fields = new Json();
        fields.put("title", "Za dużo");
        fields.put("startDate", POINT_DAY.toString());
        fields.put("reminders", List.of(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11));

        // when
        MvcResult result = callPost(owner, fields.text());

        // then
        assertRejected(result, TaskError.INVALID_REMINDER);
    }

    @Test
    void changingOnlyTheTitleDescriptionListOrTagsKeepsThePlannedDeliveries() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        UUID id = pointTask(owner, "2025-07-02T10:00", List.of(60));
        runReminders();
        TaskList list = bean(TaskListService.class).create(owner.id(), new TaskListDraft("Nowa"));
        Tag tag = bean(TagService.class).create(owner.id(), new TagDraft("tag-" + UUID.randomUUID(), null));
        Json fields = new Json();
        fields.put("title", "Inny tytuł");
        fields.put("description", "Nowy opis");
        fields.put("listId", list.id());
        List<UUID> tagIds = List.of(tag.id());
        fields.put("tagIds", tagIds);
        fields.put("startAt", "2025-07-02T10:00");
        fields.put("reminders", List.of(60));

        // when
        MvcResult updated = callPut(owner, id, fields.text());

        // then
        assertStatus(updated, 200);
        assertThat(deliveryCount(id)).isEqualTo(1);
        String unchangedKey = key(id, POINT_DAY, 60);
        assertThat(exists(unchangedKey)).isTrue();
    }

    @Test
    void changingOnlyTheRecurrenceRuleCancelsEvenSentDeliveries() throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        Json createFields = new Json();
        createFields.put("title", "Codziennie");
        createFields.put("startDate", "2025-07-01");
        createFields.put("recurrence", "DAILY");
        createFields.put("reminders", List.of(60));
        JsonNode created = createTask(owner, createFields.text());
        UUID id = UUID.fromString(text(created, "id"));
        runReminders();
        String sentKey = key(id, LocalDate.of(2025, 7, 1), 60);
        markSent(sentKey);
        Json updateFields = new Json();
        updateFields.put("title", "Codziennie");
        updateFields.put("startDate", "2025-07-01");
        updateFields.put("recurrence", "WEEKLY");
        updateFields.put("reminders", List.of(60));

        // when
        MvcResult updated = callPut(owner, id, updateFields.text());
        long afterUpdate = deliveryCount(id);
        runReminders();

        // then
        assertStatus(updated, 200);
        assertThat(afterUpdate).isZero();
        assertThat(exists(sentKey)).isTrue();
        assertThat(status(sentKey)).isEqualTo("PENDING");
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void oneBrokenTaskDoesNotStopTheRunForTheOthers(CapturedOutput output) throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        UUID broken = insertRangeTaskWithReminder(owner);
        UUID healthy = pointTask(owner, "2025-07-02T10:00", List.of(60));

        // when
        runReminders();

        // then
        assertThat(deliveryCount(healthy)).isEqualTo(1);
        assertThat(deliveryCount(broken)).isZero();
        boolean skippedLogged =
                output.getOut().lines().anyMatch(line -> line.contains("Skipped the reminders of task " + broken));
        assertThat(skippedLogged).isTrue();
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void aTaskWithoutAnchorDoesNotStopTheRunForTheOthers(CapturedOutput output) throws Exception {
        // given
        Person owner = person("reminder-" + UUID.randomUUID());
        clock().pinAt(Instant.parse("2025-07-01T00:00:00Z"));
        UUID broken = insertUnscheduledTaskWithReminder(owner);
        UUID healthy = pointTask(owner, "2025-07-02T10:00", List.of(60));

        // when
        runReminders();

        // then
        assertThat(deliveryCount(healthy)).isEqualTo(1);
        assertThat(deliveryCount(broken)).isZero();
        boolean skippedLogged =
                output.getOut().lines().anyMatch(line -> line.contains("Skipped the reminders of task " + broken));
        assertThat(skippedLogged).isTrue();
    }

    private UUID insertRangeTaskWithReminder(Person owner) {
        UUID id = UUID.randomUUID();
        UUID ownerId = owner.id().value();
        jdbc().sql("""
                        insert into task
                            (id, person_id, title, priority, list_position, zone, start_date, end_date_exclusive,
                             created_at, updated_at)
                        values (?, ?, ?, 'NONE', 1, 'Europe/Warsaw', ?, ?, now(), now())
                        """)
                .param(id)
                .param(ownerId)
                .param("Zakres " + UUID.randomUUID())
                .param(POINT_DAY)
                .param(POINT_DAY.plusDays(2))
                .update();
        insertReminder(id, ownerId, 60);
        return id;
    }

    private UUID insertUnscheduledTaskWithReminder(Person owner) {
        UUID id = UUID.randomUUID();
        UUID ownerId = owner.id().value();
        jdbc().sql("""
                        insert into task
                            (id, person_id, title, priority, list_position, created_at, updated_at)
                        values (?, ?, ?, 'NONE', 1, now(), now())
                        """)
                .param(id)
                .param(ownerId)
                .param("Bez terminu " + UUID.randomUUID())
                .update();
        insertReminder(id, ownerId, 60);
        return id;
    }

    private void insertReminder(UUID taskId, UUID ownerId, int minutesBefore) {
        jdbc().sql("""
                        insert into task_reminder_offset
                            (id, person_id, task_id, minutes_before, created_at, updated_at)
                        values (?, ?, ?, ?, now(), now())
                        """)
                .param(UUID.randomUUID())
                .param(ownerId)
                .param(taskId)
                .param(minutesBefore)
                .update();
    }

    private UUID pointTask(Person owner, String startAt, List<Integer> reminders) throws Exception {
        return pointTaskOf(owner, "Punkt", startAt, reminders);
    }

    private UUID pointTaskOf(Person owner, String title, String startAt, List<Integer> reminders) throws Exception {
        Json fields = new Json();
        fields.put("title", title);
        fields.put("startAt", startAt);
        fields.put("reminders", reminders);
        JsonNode created = createTask(owner, fields.text());
        return UUID.fromString(text(created, "id"));
    }

    private JsonNode createTask(Person owner, String body) throws Exception {
        MvcResult result = callPost(owner, body);
        assertStatus(result, 201);
        return bodyJson(result);
    }

    private MvcResult callPost(Person owner, String body) throws Exception {
        MockHttpServletRequestBuilder request = post(TASKS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
        return perform(request);
    }

    private MvcResult callPut(Person owner, UUID id, String body) throws Exception {
        String path = TASK_PATH.replace("{id}", id.toString());
        MockHttpServletRequestBuilder request = put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
        return perform(request);
    }

    private MvcResult callDelete(Person owner, UUID id) throws Exception {
        String path = TASK_PATH.replace("{id}", id.toString());
        MockHttpServletRequestBuilder request = delete(path).with(login(owner)).with(csrf());
        return perform(request);
    }

    private MvcResult callState(Person owner, UUID id, String template) throws Exception {
        String path = template.replace("{id}", id.toString());
        MockHttpServletRequestBuilder request = post(path).with(login(owner)).with(csrf());
        return perform(request);
    }

    private void runReminders() {
        bean(TaskReminderTask.class).run();
    }

    private void markSent(String key) {
        jdbc().sql("update notification_delivery set status = 'SENT', claimed_at = null where deduplication_key = ?")
                .param(key)
                .update();
    }

    private long deliveryCount(UUID taskId) {
        return jdbc().sql("select count(*) from notification_delivery where deduplication_key like ?")
                .param("TASK:" + taskId + ":%")
                .query(Long.class)
                .single();
    }

    private boolean exists(String key) {
        return deliveryCountOfKey(key) > 0;
    }

    private long deliveryCountOfKey(String key) {
        return jdbc().sql("select count(*) from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(Long.class)
                .single();
    }

    private long reminderOffsetCount(UUID taskId) {
        return jdbc().sql("select count(*) from task_reminder_offset where task_id = ?")
                .param(taskId)
                .query(Long.class)
                .single();
    }

    private UUID reminderRowId(UUID taskId, int minutesBefore) {
        return jdbc().sql("select id from task_reminder_offset where task_id = ? and minutes_before = ?")
                .param(taskId)
                .param(minutesBefore)
                .query(UUID.class)
                .single();
    }

    private Instant fireAt(String key) {
        OffsetDateTime fireAt = jdbc().sql("select fire_at from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(OffsetDateTime.class)
                .single();
        return fireAt.toInstant();
    }

    private String status(String key) {
        return jdbc().sql("select status from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(String.class)
                .single();
    }

    private String messageKey(String key) {
        return jdbc().sql("select message_key from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(String.class)
                .single();
    }

    private String relativeUrl(String key) {
        return jdbc().sql("select relative_url from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(String.class)
                .single();
    }

    private UUID personOf(String key) {
        return jdbc().sql("select person_id from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(UUID.class)
                .single();
    }

    private String parameter(String key, String name) {
        return jdbc().sql("""
                        select parameter.parameter_value
                        from notification_delivery_parameter parameter
                        join notification_delivery delivery on delivery.id = parameter.delivery_id
                        where delivery.deduplication_key = ? and parameter.parameter_name = ?
                        """).param(key).param(name).query(String.class).single();
    }

    private static String key(UUID taskId, LocalDate date, int minutes) {
        return TaskReminders.deliveryKey(taskId, date, minutes);
    }

    private static List<Integer> remindersOf(JsonNode task) {
        List<Integer> values = new ArrayList<>();
        task.path("reminders").forEach(node -> values.add(node.asInt()));
        return values;
    }

    private JsonNode bodyJson(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    private static void assertRejected(MvcResult result, TaskError error) {
        assertStatus(result, 400);
        JsonNode body = jsonOf(result);
        String code = body.path("code").asString();
        String pointer = body.path("errors").get(0).path("pointer").asString();
        assertThat(code).isEqualTo(error.getCode());
        assertThat(pointer).isEqualTo("/reminders");
    }

    private static JsonNode jsonOf(MvcResult result) {
        try {
            return MAPPER.readTree(bodyOf(result));
        } catch (Exception failure) {
            throw new IllegalStateException("The error response is not JSON.", failure);
        }
    }

    private static void assertStatus(MvcResult result, int expected) {
        assertThat(statusOf(result)).isEqualTo(expected);
    }

    private static String text(JsonNode node, String field) {
        return node.path(field).asString();
    }

    private TestClock clock() {
        return bean(TestClock.class);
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
