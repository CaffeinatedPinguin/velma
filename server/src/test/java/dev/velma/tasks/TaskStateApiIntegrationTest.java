package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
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

/** The completion, reopening, archiving and restoring of one task (ADR 0004, ADR 0005). */
class TaskStateApiIntegrationTest extends SecurityIntegrationTest {

    private static final String TASKS_PATH = "/api/v1/tasks";

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final Instant FIRST = Instant.parse("2025-07-01T07:00:00Z");

    private static final Instant SECOND = FIRST.plusSeconds(3600);

    private static final Instant THIRD = SECOND.plusSeconds(3600);

    @AfterEach
    void clearClock() {
        clock().clearPin();
    }

    @Test
    void completesAndReopensATaskAndRepeatsChangeNothing() throws Exception {
        // given
        Person owner = person("task-state-" + UUID.randomUUID());
        Task task = taskOf(owner, "Stan");
        UUID id = task.id();
        clock().pinAt(FIRST);

        // when
        MvcResult completed = call(owner, id, "complete");
        JsonNode completedJson = bodyJson(completed);
        JsonNode readBack = read(owner, id);
        String updatedAfterCompletion = updatedAtOf(id);
        clock().pinAt(SECOND);
        MvcResult repeatedCompletion = call(owner, id, "complete");
        String updatedAfterRepeatedCompletion = updatedAtOf(id);
        MvcResult reopened = call(owner, id, "reopen");
        String updatedAfterReopen = updatedAtOf(id);
        clock().pinAt(THIRD);
        MvcResult repeatedReopen = call(owner, id, "reopen");
        String updatedAfterRepeatedReopen = updatedAtOf(id);

        // then
        assertStatus(completed, 200);
        assertThat(completedJson).isEqualTo(readBack);
        assertThat(instant(completedJson, "completedAt")).isEqualTo(FIRST);
        assertNullField(completedJson, "archivedAt");
        assertStatus(repeatedCompletion, 200);
        JsonNode repeatedCompletionJson = bodyJson(repeatedCompletion);
        assertThat(instant(repeatedCompletionJson, "completedAt")).isEqualTo(FIRST);
        assertThat(updatedAfterRepeatedCompletion).isEqualTo(updatedAfterCompletion);
        assertStatus(reopened, 200);
        assertNullField(bodyJson(reopened), "completedAt");
        assertStatus(repeatedReopen, 200);
        assertNullField(bodyJson(repeatedReopen), "completedAt");
        assertThat(updatedAfterRepeatedReopen).isEqualTo(updatedAfterReopen);
    }

    @Test
    void archivesAndRestoresATaskAndRepeatsChangeNothing() throws Exception {
        // given
        Person owner = person("task-state-" + UUID.randomUUID());
        Task task = taskOf(owner, "Stan");
        UUID id = task.id();
        clock().pinAt(FIRST);

        // when
        MvcResult archived = call(owner, id, "archive");
        JsonNode archivedJson = bodyJson(archived);
        JsonNode readBack = read(owner, id);
        String updatedAfterArchive = updatedAtOf(id);
        clock().pinAt(SECOND);
        MvcResult repeatedArchive = call(owner, id, "archive");
        String updatedAfterRepeatedArchive = updatedAtOf(id);
        MvcResult restored = call(owner, id, "restore");
        String updatedAfterRestore = updatedAtOf(id);
        clock().pinAt(THIRD);
        MvcResult repeatedRestore = call(owner, id, "restore");
        String updatedAfterRepeatedRestore = updatedAtOf(id);

        // then
        assertStatus(archived, 200);
        assertThat(archivedJson).isEqualTo(readBack);
        assertThat(instant(archivedJson, "archivedAt")).isEqualTo(FIRST);
        assertNullField(archivedJson, "completedAt");
        assertStatus(repeatedArchive, 200);
        JsonNode repeatedArchiveJson = bodyJson(repeatedArchive);
        assertThat(instant(repeatedArchiveJson, "archivedAt")).isEqualTo(FIRST);
        assertThat(updatedAfterRepeatedArchive).isEqualTo(updatedAfterArchive);
        assertStatus(restored, 200);
        assertNullField(bodyJson(restored), "archivedAt");
        assertStatus(repeatedRestore, 200);
        assertNullField(bodyJson(repeatedRestore), "archivedAt");
        assertThat(updatedAfterRepeatedRestore).isEqualTo(updatedAfterRestore);
    }

    @Test
    void archivesAndRestoresACompletedTaskWithoutChangingTheCompletion() throws Exception {
        // given
        Person owner = person("task-state-" + UUID.randomUUID());
        Task task = taskOf(owner, "Stan");
        UUID id = task.id();
        clock().pinAt(FIRST);
        call(owner, id, "complete");

        // when
        clock().pinAt(SECOND);
        MvcResult archived = call(owner, id, "archive");
        MvcResult restored = call(owner, id, "restore");

        // then
        JsonNode archivedJson = bodyJson(archived);
        JsonNode restoredJson = bodyJson(restored);
        assertStatus(archived, 200);
        assertThat(instant(archivedJson, "completedAt")).isEqualTo(FIRST);
        assertThat(instant(archivedJson, "archivedAt")).isEqualTo(SECOND);
        assertStatus(restored, 200);
        assertThat(instant(restoredJson, "completedAt")).isEqualTo(FIRST);
        assertNullField(restoredJson, "archivedAt");
    }

    @Test
    void rejectsCompletionOfARepeatingTask() throws Exception {
        // given
        Person owner = person("task-state-" + UUID.randomUUID());
        Task task = recurringTaskOf(owner, "Powtarzane");
        UUID id = task.id();
        clock().pinAt(FIRST);

        // when
        MvcResult completion = call(owner, id, "complete");

        // then
        assertStatus(completion, 400);
        JsonNode stored = read(owner, id);
        assertNullField(stored, "completedAt");
        Task unchanged = bean(TaskService.class).get(owner.id(), id);
        assertThat(unchanged.completedAt()).isNull();
        assertThat(unchanged.recurrence()).isEqualTo(Recurrence.DAILY);
    }

    @Test
    void rejectsCompletionAndReopeningOfAnArchivedTask() throws Exception {
        // given
        Person owner = person("task-state-" + UUID.randomUUID());
        Task task = taskOf(owner, "Stan");
        UUID id = task.id();
        call(owner, id, "archive");

        // when
        MvcResult completion = call(owner, id, "complete");
        MvcResult reopening = call(owner, id, "reopen");

        // then
        JsonNode completionJson = bodyJson(completion);
        JsonNode reopeningJson = bodyJson(reopening);
        JsonNode stored = read(owner, id);
        assertStatus(completion, 409);
        assertText(completionJson, "code", TaskError.TASK_ARCHIVED.getCode());
        assertStatus(reopening, 409);
        assertText(reopeningJson, "code", TaskError.TASK_ARCHIVED.getCode());
        assertNullField(stored, "completedAt");
        boolean archived = stored.path("archivedAt").isNull();
        assertThat(archived).isFalse();
    }

    @Test
    void answersNotFoundForEveryStateChangeOfForeignAndMissingTasks() throws Exception {
        // given
        Person owner = person("task-state-" + UUID.randomUUID());
        Person other = person("task-state-other-" + UUID.randomUUID());
        Task foreign = taskOf(other, "Cudze");
        UUID foreignId = foreign.id();
        UUID missing = UUID.randomUUID();

        // when
        // then
        for (String action : List.of("complete", "reopen", "archive", "restore")) {
            assertStatus(call(owner, foreignId, action), 404);
            assertStatus(call(owner, missing, action), 404);
        }
        Task unchanged = bean(TaskService.class).get(other.id(), foreign.id());
        assertThat(unchanged.completedAt()).isNull();
        assertThat(unchanged.archivedAt()).isNull();
    }

    @Test
    void editsAndDeletesCompletedAndArchivedTasksWithoutChangingTheirState() throws Exception {
        // given
        Person owner = person("task-state-" + UUID.randomUUID());
        Task task = taskOf(owner, "Stan");
        UUID id = task.id();
        String updatedBody = "{\"title\":\"Po edycji\"}";
        String archivedBody = "{\"title\":\"Po archiwizacji\"}";
        clock().pinAt(FIRST);
        call(owner, id, "complete");
        call(owner, id, "archive");

        // when
        MvcResult editedArchived = callPut(owner, id, archivedBody);
        call(owner, id, "restore");
        MvcResult editedCompleted = callPut(owner, id, updatedBody);
        MvcResult deleted = callDelete(owner, id);

        // then
        JsonNode editedArchivedJson = bodyJson(editedArchived);
        assertStatus(editedArchived, 200);
        assertThat(instant(editedArchivedJson, "completedAt")).isEqualTo(FIRST);
        boolean archived = editedArchivedJson.path("archivedAt").isNull();
        assertThat(archived).isFalse();
        JsonNode editedCompletedJson = bodyJson(editedCompleted);
        assertStatus(editedCompleted, 200);
        assertThat(instant(editedCompletedJson, "completedAt")).isEqualTo(FIRST);
        assertNullField(editedCompletedJson, "archivedAt");
        assertStatus(deleted, 204);
        assertStatus(callGet(owner, id), 404);
    }

    @Test
    void countsOnlyAnOpenTaskAsOverdue() throws Exception {
        // given
        Person owner = person("task-state-" + UUID.randomUUID());
        Task task = scheduledTaskOf(owner, "Termin");
        UUID id = task.id();
        clock().pinAt(Instant.parse("2025-07-01T07:00:01Z"));

        // when
        JsonNode open = read(owner, id);
        MvcResult completed = call(owner, id, "complete");
        MvcResult reopened = call(owner, id, "reopen");
        MvcResult archived = call(owner, id, "archive");
        MvcResult restored = call(owner, id, "restore");

        // then
        assertOverdue(open, true);
        assertOverdue(bodyJson(completed), false);
        assertOverdue(bodyJson(reopened), true);
        assertOverdue(bodyJson(archived), false);
        assertOverdue(bodyJson(restored), true);
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void logsEachStateChangeOnceWithTheTaskIdAndNeverTheTitle(CapturedOutput output) throws Exception {
        // given
        Person owner = person("task-state-log-" + UUID.randomUUID());
        String title = "Secret state title " + UUID.randomUUID();
        UUID id = taskOf(owner, title).id();
        String personId = owner.id().value().toString();

        // when
        call(owner, id, "complete");
        call(owner, id, "complete");
        call(owner, id, "reopen");
        call(owner, id, "archive");
        call(owner, id, "restore");

        // then
        assertThat(logLine(output, id, "Completed task")).contains("INFO", personId);
        assertThat(logLine(output, id, "Reopened task")).contains("INFO", personId);
        assertThat(logLine(output, id, "Archived task")).contains("INFO", personId);
        assertThat(logLine(output, id, "Restored task")).contains("INFO", personId);
        assertThat(logLineCount(output, id, "Completed task")).isEqualTo(1L);
        assertThat(output.getOut()).doesNotContain(title);
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void aStateChangeOfAMissingTaskLeavesAnInfoLineWithTheIds(CapturedOutput output) throws Exception {
        // given
        Person owner = person("task-state-missing-" + UUID.randomUUID());
        UUID missing = UUID.randomUUID();

        // when
        call(owner, missing, "complete");

        // then
        String personId = owner.id().value().toString();
        assertThat(logLine(output, missing, "Rejected a state change")).contains("INFO", personId);
    }

    private MvcResult call(Person owner, UUID id, String action) throws Exception {
        String path = TASKS_PATH + "/" + id + "/" + action;
        MockHttpServletRequestBuilder request = post(path).with(login(owner)).with(csrf());
        return perform(request);
    }

    private MvcResult callGet(Person owner, UUID id) throws Exception {
        MockHttpServletRequestBuilder request = get(TASKS_PATH + "/" + id).with(login(owner));
        return perform(request);
    }

    private MvcResult callPut(Person owner, UUID id, String body) throws Exception {
        MockHttpServletRequestBuilder request = put(TASKS_PATH + "/" + id)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
        return perform(request);
    }

    private MvcResult callDelete(Person owner, UUID id) throws Exception {
        MockHttpServletRequestBuilder request =
                delete(TASKS_PATH + "/" + id).with(login(owner)).with(csrf());
        return perform(request);
    }

    private JsonNode read(Person owner, UUID id) throws Exception {
        MvcResult result = callGet(owner, id);
        assertStatus(result, 200);
        return bodyJson(result);
    }

    private Task taskOf(Person owner, String title) {
        TaskDraft draft = new TaskDraft(
                title, null, TaskPriority.NONE, null, List.of(), null, null, null, null, null, null, null);
        return bean(TaskService.class).create(owner.id(), draft);
    }

    private Task scheduledTaskOf(Person owner, String title) {
        LocalDateTime startAt = LocalDateTime.of(2025, 7, 1, 9, 0);
        TaskDraft draft = new TaskDraft(
                title, null, TaskPriority.NONE, null, List.of(), null, null, startAt, null, null, null, null);
        return bean(TaskService.class).create(owner.id(), draft);
    }

    private Task recurringTaskOf(Person owner, String title) {
        TaskDraft draft = new TaskDraft(
                title,
                null,
                TaskPriority.NONE,
                null,
                List.of(),
                LocalDate.of(2025, 7, 1),
                null,
                null,
                null,
                null,
                Recurrence.DAILY,
                null);
        return bean(TaskService.class).create(owner.id(), draft);
    }

    private String updatedAtOf(UUID id) {
        return jdbc().sql("select updated_at from task where id = ?")
                .param(id)
                .query(String.class)
                .single();
    }

    private static String logLine(CapturedOutput output, UUID id, String action) {
        return output.getOut()
                .lines()
                .filter(line -> line.contains(id.toString()) && line.contains(action))
                .findFirst()
                .orElse("");
    }

    private static long logLineCount(CapturedOutput output, UUID id, String action) {
        return output.getOut()
                .lines()
                .filter(line -> line.contains(id.toString()) && line.contains(action))
                .count();
    }

    private JsonNode bodyJson(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    private static Instant instant(JsonNode node, String field) {
        String value = node.path(field).asString();
        return Instant.parse(value);
    }

    private static void assertStatus(MvcResult result, int expected) {
        assertThat(statusOf(result)).isEqualTo(expected);
    }

    private static void assertText(JsonNode node, String field, String expected) {
        String value = node.path(field).asString();
        assertThat(value).as(field).isEqualTo(expected);
    }

    private static void assertNullField(JsonNode node, String field) {
        boolean isNull = node.path(field).isNull();
        assertThat(isNull).as(field).isTrue();
    }

    private static void assertOverdue(JsonNode node, boolean expected) {
        JsonNode value = node.path("overdue");
        assertThat(value.isBoolean()).as("overdue").isTrue();
        assertThat(value.asBoolean()).as("overdue").isEqualTo(expected);
    }

    private TestClock clock() {
        return bean(TestClock.class);
    }
}
