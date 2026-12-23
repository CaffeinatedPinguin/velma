package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** The manual order of the open tasks of a list and of the Inbox (ADR 0002, ADR 0004). */
@ExtendWith(OutputCaptureExtension.class)
class TaskOrderIntegrationTest extends SecurityIntegrationTest {

    private static final String TASKS_PATH = "/api/v1/tasks";

    private static final String POSITION_PATH = TASKS_PATH + "/{id}/position";

    private static final String POSITION_POINTER = "/targetPosition";

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @Test
    void newTasksAppendAndTheTargetIsClampedOrRejected() throws Exception {
        // given
        Person owner = person("task-order-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        Task first = taskOf(owner, listId, "Pierwsze");
        Task second = taskOf(owner, listId, "Drugie");
        Task third = taskOf(owner, listId, "Trzecie");

        // when
        MvcResult toTheEnd = move(owner, first.id(), 99);
        MvcResult toTheStart = move(owner, third.id(), 1);
        MvcResult zero = move(owner, first.id(), 0);
        MvcResult negative = move(owner, first.id(), Integer.MIN_VALUE);

        // then
        assertThat(idsOf(toTheEnd)).containsExactly(second.id(), third.id(), first.id());
        assertThat(positionsOf(toTheEnd)).containsExactly(1, 2, 3);
        assertThat(idsOf(toTheStart)).containsExactly(third.id(), second.id(), first.id());
        assertThat(openIdsIn(listId)).containsExactly(third.id(), second.id(), first.id());
        assertThat(openPositionsIn(listId)).containsExactly(1, 2, 3);
        assertThat(statusOf(zero)).isEqualTo(400);
        assertThat(codeOf(zero)).isEqualTo(TaskError.TASK_POSITION_INVALID.getCode());
        assertThat(pointerOf(zero)).isEqualTo(POSITION_POINTER);
        assertThat(statusOf(negative)).isEqualTo(400);
        assertThat(codeOf(negative)).isEqualTo(TaskError.TASK_POSITION_INVALID.getCode());
    }

    @Test
    void keepsTheInboxAndEachListAsSeparateRanges() throws Exception {
        // given
        Person owner = person("task-order-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        Task inListFirst = taskOf(owner, listId, "L1");
        Task inListSecond = taskOf(owner, listId, "L2");
        Task inboxFirst = taskOf(owner, null, "S1");
        Task inboxSecond = taskOf(owner, null, "S2");

        // when
        MvcResult listMove = move(owner, inListSecond.id(), 1);
        MvcResult inboxMove = move(owner, inboxSecond.id(), 1);

        // then
        assertThat(idsOf(listMove)).containsExactly(inListSecond.id(), inListFirst.id());
        assertThat(idsOf(inboxMove)).containsExactly(inboxSecond.id(), inboxFirst.id());
        assertThat(openIdsIn(listId)).containsExactly(inListSecond.id(), inListFirst.id());
        assertThat(openInboxIds(owner)).containsExactly(inboxSecond.id(), inboxFirst.id());
    }

    @Test
    void rejectsMissingForeignAndClosedTasks() throws Exception {
        // given
        Person owner = person("task-order-" + UUID.randomUUID());
        Person other = person("task-order-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        Task open = taskOf(owner, listId, "Otwarte");
        Task completed = taskOf(owner, listId, "Ukończone");
        Task archived = taskOf(owner, listId, "Zarchiwizowane");
        Task foreign = taskOf(other, null, "Cudze");
        taskService().complete(owner.id(), completed.id());
        taskService().archive(owner.id(), archived.id());

        // when
        MvcResult missing = move(owner, UUID.randomUUID(), 1);
        MvcResult foreignMove = move(owner, foreign.id(), 1);
        MvcResult completedMove = move(owner, completed.id(), 1);
        MvcResult archivedMove = move(owner, archived.id(), 1);

        // then
        assertThat(statusOf(missing)).isEqualTo(404);
        assertThat(statusOf(foreignMove)).isEqualTo(404);
        assertThat(statusOf(completedMove)).isEqualTo(409);
        assertThat(codeOf(completedMove)).isEqualTo(TaskError.TASK_NOT_REORDERABLE.getCode());
        assertThat(statusOf(archivedMove)).isEqualTo(409);
        assertThat(codeOf(archivedMove)).isEqualTo(TaskError.TASK_NOT_REORDERABLE.getCode());
        assertThat(openIdsIn(listId)).containsExactly(open.id());
    }

    @Test
    void compactsOpenTasksAfterCompletionArchivalReopenAndDeletion() throws Exception {
        // given
        Person owner = person("task-order-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        Task first = taskOf(owner, listId, "A");
        Task second = taskOf(owner, listId, "B");
        Task third = taskOf(owner, listId, "C");
        Task fourth = taskOf(owner, listId, "D");

        // when
        taskService().complete(owner.id(), second.id());

        // then
        assertThat(openIdsIn(listId)).containsExactly(first.id(), third.id(), fourth.id());
        assertThat(openPositionsIn(listId)).containsExactly(1, 2, 3);
        int stored = storedPosition(second.id());
        assertThat(stored).isEqualTo(2);

        // when
        taskService().delete(owner.id(), third.id());

        // then
        assertThat(openIdsIn(listId)).containsExactly(first.id(), fourth.id());
        assertThat(openPositionsIn(listId)).containsExactly(1, 2);

        // when
        taskService().archive(owner.id(), fourth.id());

        // then
        assertThat(openIdsIn(listId)).containsExactly(first.id());
        assertThat(openPositionsIn(listId)).containsExactly(1);

        // when
        taskService().reopen(owner.id(), second.id());
        taskService().restore(owner.id(), fourth.id());

        // then
        assertThat(openIdsIn(listId)).containsExactly(first.id(), second.id(), fourth.id());
        assertThat(openPositionsIn(listId)).containsExactly(1, 2, 3);
    }

    @Test
    void movingBetweenListsAndTheInboxCompactsTheSourceAndAppendsToTheTarget() throws Exception {
        // given
        Person owner = person("task-order-" + UUID.randomUUID());
        TaskList source = taskListOf(owner, "Zrodlo");
        TaskList target = taskListOf(owner, "Cel");
        UUID sourceId = source.id();
        UUID targetId = target.id();
        Task first = taskOf(owner, sourceId, "A");
        Task moving = taskOf(owner, sourceId, "B");
        Task third = taskOf(owner, sourceId, "C");
        Task targetFirst = taskOf(owner, targetId, "X");
        Task inbox = taskOf(owner, null, "S");

        // when
        Task movedToList = updateList(owner, moving, targetId);
        Task movedToInbox = updateList(owner, third, null);
        Task movedFromInbox = updateList(owner, inbox, sourceId);

        // then
        assertThat(movedToList.listId()).isEqualTo(targetId);
        assertThat(movedToInbox.listId()).isNull();
        assertThat(openIdsIn(sourceId)).containsExactly(first.id(), movedFromInbox.id());
        assertThat(openPositionsIn(sourceId)).containsExactly(1, 2);
        assertThat(openIdsIn(targetId)).containsExactly(targetFirst.id(), moving.id());
        assertThat(openPositionsIn(targetId)).containsExactly(1, 2);
        assertThat(openInboxIds(owner)).containsExactly(movedToInbox.id());
        assertThat(openInboxPositions(owner)).containsExactly(1);
    }

    @Test
    void aMoveChangesOnlyThePositionAndKeepsTheReminders() throws Exception {
        // given
        Person owner = person("task-order-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        LocalDateTime startAt = LocalDateTime.of(2025, 7, 1, 9, 0);
        TaskDraft draft = new TaskDraft(
                "Z przypomnieniem",
                "Opis",
                TaskPriority.HIGH,
                listId,
                List.of(),
                null,
                null,
                startAt,
                null,
                null,
                null,
                List.of(15));

        Task scheduled = taskService().create(owner.id(), draft);
        Task other = taskOf(owner, listId, "Inne");

        // when
        MvcResult moved = move(owner, scheduled.id(), 1);

        // then
        Task read = taskService().get(owner.id(), scheduled.id());
        assertThat(statusOf(moved)).isEqualTo(200);
        assertThat(read.title()).isEqualTo("Z przypomnieniem");
        assertThat(read.priority()).isEqualTo(TaskPriority.HIGH);
        assertThat(read.schedule()).isEqualTo(scheduled.schedule());
        assertThat(read.reminders()).extracting(TaskReminder::minutesBefore).containsExactly(15);
        assertThat(openIdsIn(listId)).containsExactly(scheduled.id(), other.id());
    }

    @Test
    void ordersTasksOfDifferentListsForOneDayAndRefusesAForeignTask() throws Exception {
        // given
        Person owner = person("task-day-" + UUID.randomUUID());
        Person other = person("task-day-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        Task inboxTask = taskOf(owner, null, "Skrzynka");
        Task listedTask = taskOf(owner, listId, "Na liście");
        Task foreignTask = taskOf(other, null, "Cudze");
        UUID inbox = inboxTask.id();
        UUID listed = listedTask.id();
        UUID foreign = foreignTask.id();

        // when
        MvcResult ordered = orderDay(owner, List.of(listed, inbox));
        MvcResult refused = orderDay(owner, List.of(inbox, foreign));

        // then
        assertThat(statusOf(ordered)).isEqualTo(204);
        assertThat(statusOf(refused)).isEqualTo(404);
        Integer first = storedDayPosition(listed);
        Integer second = storedDayPosition(inbox);
        Integer untouched = storedDayPosition(foreign);
        assertThat(first).isEqualTo(1);
        assertThat(second).isEqualTo(2);
        assertThat(untouched).isNull();
    }

    private MvcResult orderDay(Person owner, List<UUID> ids) throws Exception {
        Map<String, Object> body = Map.of("taskIds", ids);
        String json = MAPPER.writeValueAsString(body);
        String path = TASKS_PATH + "/day-order";
        MockHttpServletRequestBuilder request = put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json);

        return perform(request);
    }

    private @Nullable Integer storedDayPosition(UUID id) {
        var statement = jdbc().sql("select day_position from task where id = ?").param(id);
        var rows = statement.query((row, index) -> (Integer) row.getObject(1));

        return rows.list().getFirst();
    }

    private MvcResult move(Person owner, UUID id, int targetPosition) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("targetPosition", targetPosition);
        String json = MAPPER.writeValueAsString(body);
        String path = POSITION_PATH.replace("{id}", id.toString());
        MockHttpServletRequestBuilder request = put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json);

        return perform(request);
    }

    private static JsonNode bodyJson(MvcResult result) throws Exception {
        String body = bodyOf(result);
        return MAPPER.readTree(body);
    }

    private static List<UUID> idsOf(MvcResult result) throws Exception {
        JsonNode body = bodyJson(result);
        List<UUID> ids = new ArrayList<>();
        for (JsonNode entry : body) {
            String id = entry.path("id").asString();
            ids.add(UUID.fromString(id));
        }

        return ids;
    }

    private static List<Integer> positionsOf(MvcResult result) throws Exception {
        JsonNode body = bodyJson(result);
        List<Integer> positions = new ArrayList<>();
        for (JsonNode entry : body) {
            int position = entry.path("position").asInt();
            positions.add(position);
        }

        return positions;
    }

    private static String codeOf(MvcResult result) throws Exception {
        JsonNode body = bodyJson(result);
        return body.path("code").asString();
    }

    private static String pointerOf(MvcResult result) throws Exception {
        JsonNode body = bodyJson(result);
        return body.path("errors").path(0).path("pointer").asString();
    }

    private int storedPosition(UUID id) {
        Integer stored = jdbc().sql("select list_position from task where id = ?")
                .param(id)
                .query(Integer.class)
                .single();

        return Objects.requireNonNull(stored);
    }

    private List<UUID> openIdsIn(UUID listId) {
        return jdbc()
                .sql("select id from task where list_id = ? and completed_at is null"
                        + " and archived_at is null order by list_position, created_at, id")
                .param(listId)
                .query(UUID.class)
                .list()
                .stream()
                .map(Objects::requireNonNull)
                .toList();
    }

    private List<Integer> openPositionsIn(UUID listId) {
        return jdbc()
                .sql("select list_position from task where list_id = ? and completed_at is null"
                        + " and archived_at is null order by list_position, created_at, id")
                .param(listId)
                .query(Integer.class)
                .list()
                .stream()
                .map(Objects::requireNonNull)
                .toList();
    }

    private List<UUID> openInboxIds(Person owner) {
        UUID ownerId = owner.id().value();
        return jdbc()
                .sql("select id from task where person_id = ? and list_id is null"
                        + " and completed_at is null and archived_at is null order by list_position, created_at, id")
                .param(ownerId)
                .query(UUID.class)
                .list()
                .stream()
                .map(Objects::requireNonNull)
                .toList();
    }

    private List<Integer> openInboxPositions(Person owner) {
        UUID ownerId = owner.id().value();
        return jdbc()
                .sql("select list_position from task where person_id = ? and list_id is null"
                        + " and completed_at is null and archived_at is null order by list_position, created_at, id")
                .param(ownerId)
                .query(Integer.class)
                .list()
                .stream()
                .map(Objects::requireNonNull)
                .toList();
    }

    private Task taskOf(Person owner, @Nullable UUID listId, String title) {
        TaskDraft draft = new TaskDraft(
                title, null, TaskPriority.NONE, listId, List.of(), null, null, null, null, null, null, null);

        return taskService().create(owner.id(), draft);
    }

    private Task updateList(Person owner, Task task, @Nullable UUID listId) {
        TaskDraft draft = new TaskDraft(
                task.title(), null, TaskPriority.NONE, listId, List.of(), null, null, null, null, null, null, null);

        return taskService().update(owner.id(), task.id(), draft, null);
    }

    private TaskList taskListOf(Person owner, String name) {
        return bean(TaskListService.class).create(owner.id(), new TaskListDraft(name));
    }

    private TaskService taskService() {
        return bean(TaskService.class);
    }
}
