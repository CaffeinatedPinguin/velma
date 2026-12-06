package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.web.PageQuery;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.LockSupport;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

@ExtendWith(OutputCaptureExtension.class)
class KanbanColumnApiIntegrationTest extends SecurityIntegrationTest {

    private static final String LISTS_PATH = "/api/v1/task-lists";

    private static final String COLUMNS_PATH = LISTS_PATH + "/{listId}/kanban-columns";

    private static final String COLUMN_PATH = COLUMNS_PATH + "/{columnId}";

    private static final String POSITION_PATH = COLUMN_PATH + "/position";

    private static final int PAGE_SIZE = 100;

    private static final long WAIT_SECONDS = 120;

    private static final int LIST_LOCK_WAITERS = 2;

    private static final long LOCK_POLL_MILLIS = 20;

    private static final long LOCK_WAIT_SECONDS = 30;

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @Test
    void aNewListHasNoKanbanColumns() throws Exception {
        // given
        Person owner = person("kanban-column-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();

        // when
        MvcResult result = perform(getColumns(owner, listId));

        // then
        JsonNode page = bodyJson(result);
        JsonNode totalElements = page.path("totalElements");
        JsonNode items = page.path("items");
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(totalElements.asLong()).isZero();
        assertThat(items.size()).isZero();
    }

    @Test
    void createsAColumnAtTheEndWithItsLocation() throws Exception {
        // given
        Person owner = person("kanban-column-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        kanbanColumnOf(owner, listId, "Pierwsza");
        String body = nameBody("  Druga  ");

        // when
        MvcResult result = perform(postColumn(owner, listId, body));

        // then
        JsonNode response = bodyJson(result);
        JsonNode id = response.path("id");
        JsonNode name = response.path("name");
        JsonNode position = response.path("position");
        String location = headerOf(result, HttpHeaders.LOCATION);
        String expectedLocation = columnsPathOf(listId) + "/" + id.asString();
        assertThat(statusOf(result)).isEqualTo(201);
        assertThat(name.asString()).isEqualTo("Druga");
        assertThat(position.asInt()).isEqualTo(2);
        assertThat(location).isEqualTo(expectedLocation);
    }

    @Test
    void acceptsTheNameBoundariesAndRejectsBlankAndOversizedName() throws Exception {
        // given
        Person owner = person("kanban-column-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        String atLimit = "a".repeat(CatalogNames.NAME_MAX_LENGTH);
        String overLimit = "a".repeat(CatalogNames.NAME_MAX_LENGTH + 1);
        String singleCharacterBody = nameBody("A");
        String atLimitBody = nameBody(atLimit);
        String blankBody = nameBody("   ");
        String tooLongBody = nameBody(overLimit);

        // when
        MvcResult oneCharacter = perform(postColumn(owner, listId, singleCharacterBody));
        MvcResult atTheLimit = perform(postColumn(owner, listId, atLimitBody));
        MvcResult blank = perform(postColumn(owner, listId, blankBody));
        MvcResult tooLong = perform(postColumn(owner, listId, tooLongBody));

        // then
        assertThat(statusOf(oneCharacter)).isEqualTo(201);
        assertThat(statusOf(atTheLimit)).isEqualTo(201);
        assertThat(statusOf(blank)).isEqualTo(400);
        assertThat(statusOf(tooLong)).isEqualTo(400);
        assertThat(pointerOf(blank)).isEqualTo("/name");
        assertThat(pointerOf(tooLong)).isEqualTo("/name");
        assertThat(pointerCodeOf(tooLong)).isEqualTo(TaskError.KANBAN_COLUMN_NAME_INVALID.getCode());
    }

    @Test
    void renamesAColumnAndKeepsItsPosition() throws Exception {
        // given
        Person owner = person("kanban-column-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        KanbanColumn first = kanbanColumnOf(owner, listId, "Pierwsza");
        UUID firstId = first.id();
        kanbanColumnOf(owner, listId, "Druga");
        String body = nameBody("  Nowa  ");

        // when
        MvcResult result = perform(putColumn(owner, listId, firstId, body));

        // then
        JsonNode response = bodyJson(result);
        JsonNode items = columnsOf(owner, listId);
        String name = response.path("name").asString();
        int position = response.path("position").asInt();
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(name).isEqualTo("Nowa");
        assertThat(position).isEqualTo(1);
        assertThat(namesOf(items)).containsExactly("Nowa", "Druga");
        assertThat(positionsOf(items)).containsExactly(1, 2);
    }

    @Test
    void movesAColumnClampingAboveTheListAndRejectingNonPositiveTargets() throws Exception {
        // given
        Person owner = person("kanban-column-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        KanbanColumn first = kanbanColumnOf(owner, listId, "A");
        KanbanColumn second = kanbanColumnOf(owner, listId, "B");
        UUID firstId = first.id();
        UUID secondId = second.id();
        kanbanColumnOf(owner, listId, "C");

        // when
        MvcResult clamped = perform(moveColumn(owner, listId, firstId, 999));
        MvcResult intoTheMiddle = perform(moveColumn(owner, listId, firstId, 2));
        MvcResult zero = perform(moveColumn(owner, listId, secondId, 0));
        MvcResult negative = perform(moveColumn(owner, listId, secondId, -5));

        // then
        JsonNode clampedBody = bodyJson(clamped);
        JsonNode middleBody = bodyJson(intoTheMiddle);
        JsonNode items = columnsOf(owner, listId);
        assertThat(statusOf(clamped)).isEqualTo(200);
        assertThat(namesOf(clampedBody)).containsExactly("B", "C", "A");
        assertThat(positionsOf(clampedBody)).containsExactly(1, 2, 3);
        assertThat(statusOf(intoTheMiddle)).isEqualTo(200);
        assertThat(namesOf(middleBody)).containsExactly("B", "A", "C");
        assertThat(namesOf(items)).containsExactly("B", "A", "C");
        assertThat(positionsOf(items)).containsExactly(1, 2, 3);
        assertThat(statusOf(zero)).isEqualTo(400);
        assertThat(statusOf(negative)).isEqualTo(400);
        assertThat(pointerCodeOf(zero)).isEqualTo(TaskError.KANBAN_COLUMN_POSITION_INVALID.getCode());
        assertThat(pointerOf(zero)).isEqualTo("/targetPosition");
    }

    @Test
    void deletingAColumnAnswersNoContentAndClosesTheGap() throws Exception {
        // given
        Person owner = person("kanban-column-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        kanbanColumnOf(owner, listId, "A");
        KanbanColumn second = kanbanColumnOf(owner, listId, "B");
        UUID secondId = second.id();
        kanbanColumnOf(owner, listId, "C");
        kanbanColumnOf(owner, listId, "D");

        // when
        MvcResult deleted = perform(deleteColumn(owner, listId, secondId));
        MvcResult afterDelete = perform(deleteColumn(owner, listId, secondId));

        // then
        JsonNode items = columnsOf(owner, listId);
        assertThat(statusOf(deleted)).isEqualTo(204);
        assertThat(statusOf(afterDelete)).isEqualTo(404);
        assertThat(namesOf(items)).containsExactly("A", "C", "D");
        assertThat(positionsOf(items)).containsExactly(1, 2, 3);
    }

    @Test
    void aCreatedAndADeletedColumnLeaveAnInfoLineWithTheIdAndNoLineWithTheName(CapturedOutput output) {
        // given
        Person owner = person("kanban-column-log-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        String name = "TajnaNazwa-" + UUID.randomUUID();

        // when
        KanbanColumn created = kanbanColumnService().create(owner.id(), listId, new KanbanColumnDraft(name));
        UUID columnId = created.id();
        kanbanColumnService().delete(owner.id(), listId, columnId);

        // then
        List<String> createdLines = logEntries(output, "Created kanban column " + columnId);
        List<String> deletedLines = logEntries(output, "Deleted kanban column " + columnId);
        assertThat(createdLines).hasSize(1);
        assertThat(deletedLines).hasSize(1);
        assertThat(createdLines.getFirst()).contains("INFO");
        assertThat(deletedLines.getFirst()).contains("INFO");
        assertThat(output.getAll()).doesNotContain(name);
    }

    @Test
    void anotherPersonsListOrColumnAndAColumnOfAnotherListAnswerNotFound() throws Exception {
        // given
        Person owner = person("kanban-column-owner-" + UUID.randomUUID());
        Person other = person("kanban-column-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Wlasna");
        TaskList otherList = taskListOf(owner, "Druga");
        KanbanColumn column = kanbanColumnOf(owner, list.id(), "Kolumna");
        UUID listId = list.id();
        UUID otherListId = otherList.id();
        UUID columnId = column.id();
        taskListOf(other, "Cudza");
        String renamedBody = nameBody("Przejeta");

        // when
        MvcResult getOtherList = perform(getColumns(other, listId));
        MvcResult createInOtherList = perform(postColumn(other, listId, renamedBody));
        MvcResult updateOtherColumn = perform(putColumn(other, listId, columnId, renamedBody));
        MvcResult deleteOtherColumn = perform(deleteColumn(other, listId, columnId));
        MvcResult moveOtherColumn = perform(moveColumn(other, listId, columnId, 1));
        MvcResult updateUnderAnotherList = perform(putColumn(owner, otherListId, columnId, renamedBody));
        MvcResult deleteUnderAnotherList = perform(deleteColumn(owner, otherListId, columnId));
        MvcResult moveUnderAnotherList = perform(moveColumn(owner, otherListId, columnId, 1));

        // then
        KanbanColumn unchanged = columnsOfList(owner, listId).getFirst();
        Optional<TaskList> storedOtherList = taskListService().find(owner.id(), otherListId);
        int otherListColumns = columnsOf(owner, otherListId).size();
        assertThat(statusOf(getOtherList)).isEqualTo(404);
        assertThat(statusOf(createInOtherList)).isEqualTo(404);
        assertThat(statusOf(updateOtherColumn)).isEqualTo(404);
        assertThat(statusOf(deleteOtherColumn)).isEqualTo(404);
        assertThat(statusOf(moveOtherColumn)).isEqualTo(404);
        assertThat(statusOf(updateUnderAnotherList)).isEqualTo(404);
        assertThat(statusOf(deleteUnderAnotherList)).isEqualTo(404);
        assertThat(statusOf(moveUnderAnotherList)).isEqualTo(404);
        assertThat(unchanged.name()).isEqualTo("Kolumna");
        assertThat(unchanged.position()).isEqualTo(1);
        assertThat(storedOtherList).isPresent();
        assertThat(otherListColumns).isZero();
    }

    @Test
    void deletingTheListCascadesToItsColumns() throws Exception {
        // given
        Person owner = person("kanban-column-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        kanbanColumnOf(owner, listId, "A");
        kanbanColumnOf(owner, listId, "B");

        // when
        MvcResult deleted = perform(deleteList(owner, listId));
        MvcResult readColumns = perform(getColumns(owner, listId));

        // then
        long stored = jdbc().sql("select count(*) from kanban_column where list_id = :listId")
                .param("listId", listId)
                .query(Long.class)
                .single();
        assertThat(statusOf(deleted)).isEqualTo(204);
        assertThat(statusOf(readColumns)).isEqualTo(404);
        assertThat(stored).isZero();
    }

    @Test
    void parallelCreatesWaitForTheListLockAndKeepDensePositions() throws Exception {
        // given
        Person owner = person("kanban-column-parallel-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        kanbanColumnOf(owner, listId, "Bazowa");
        String firstBody = nameBody("Rownolegla-A");
        String secondBody = nameBody("Rownolegla-B");
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try (Connection connection = bean(DataSource.class).getConnection()) {
            connection.setAutoCommit(false);
            lockList(connection, listId);
            int holderPid = holderPid(connection);
            Future<Integer> first = executor.submit(gated(ready, start, () -> createStatus(owner, listId, firstBody)));
            Future<Integer> second =
                    executor.submit(gated(ready, start, () -> createStatus(owner, listId, secondBody)));

            // when
            assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            awaitListLockWaiters(holderPid, LIST_LOCK_WAITERS);
            connection.commit();
            List<Integer> statuses =
                    List.of(first.get(WAIT_SECONDS, TimeUnit.SECONDS), second.get(WAIT_SECONDS, TimeUnit.SECONDS));

            // then
            JsonNode items = columnsOf(owner, listId);
            assertThat(statuses).containsExactly(201, 201);
            assertThat(positionsOf(items)).containsExactly(1, 2, 3);
        } finally {
            executor.shutdownNow();
        }
    }

    private int createStatus(Person owner, UUID listId, String body) throws Exception {
        MockHttpServletRequestBuilder request = postColumn(owner, listId, body);
        MvcResult result = perform(request);
        return statusOf(result);
    }

    /**
     * Waits until the given number of requests are blocked behind the held task_list row, then
     * returns so the holder commits at once. No fixed sleep: a short bounded poll keeps the row
     * locked for milliseconds, far below lock_timeout, and counts only sessions in this database
     * that wait behind this holder, also when one request queues behind another waiter.
     */
    private void awaitListLockWaiters(int holderPid, int expected) {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(LOCK_WAIT_SECONDS);
        int waiting = 0;
        while (waiting < expected && System.nanoTime() < deadline) {
            waiting = listLockWaiters(holderPid);
            if (waiting < expected) {
                LockSupport.parkNanos(TimeUnit.MILLISECONDS.toNanos(LOCK_POLL_MILLIS));
            }
        }
        assertThat(waiting).as("requests blocked behind the task_list row").isEqualTo(expected);
    }

    private int listLockWaiters(int holderPid) {
        long waiting = jdbc().sql("""
                with recursive blocked(pid) as (
                    select pid
                    from pg_stat_activity
                    where datname = current_database()
                      and ? = any (pg_blocking_pids(pid))
                  union
                    select waiting.pid
                    from pg_stat_activity waiting
                    join blocked blocker on blocker.pid = any (pg_blocking_pids(waiting.pid))
                )
                select count(*)
                from blocked
                """).param(holderPid).query(Long.class).single();
        return (int) waiting;
    }

    private static int holderPid(Connection connection) throws Exception {
        try (PreparedStatement query = connection.prepareStatement("select pg_backend_pid()");
                ResultSet row = query.executeQuery()) {
            assertThat(row.next()).isTrue();
            return row.getInt(1);
        }
    }

    private static void lockList(Connection connection, UUID listId) throws Exception {
        try (PreparedStatement lock = connection.prepareStatement("select id from task_list where id = ? for update")) {
            lock.setObject(1, listId);
            try (ResultSet rows = lock.executeQuery()) {
                assertThat(rows.next()).isTrue();
            }
        }
    }

    private KanbanColumn kanbanColumnOf(Person owner, UUID listId, String name) {
        return kanbanColumnService().create(owner.id(), listId, new KanbanColumnDraft(name));
    }

    private JsonNode columnsOf(Person owner, UUID listId) throws Exception {
        MvcResult result = perform(getColumns(owner, listId));
        assertThat(statusOf(result)).isEqualTo(200);
        return bodyJson(result).path("items");
    }

    private List<KanbanColumn> columnsOfList(Person owner, UUID listId) {
        return kanbanColumnService()
                .list(owner.id(), listId, new PageQuery(null, null, null))
                .items();
    }

    private JsonNode bodyJson(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    private static String pointerOf(MvcResult result) throws Exception {
        return bodyJsonOf(result).path("errors").path(0).path("pointer").asString();
    }

    private static String pointerCodeOf(MvcResult result) throws Exception {
        return bodyJsonOf(result).path("errors").path(0).path("code").asString();
    }

    private static JsonNode bodyJsonOf(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    private static List<String> logEntries(CapturedOutput output, String fragment) {
        return output.getOut().lines().filter(line -> line.contains(fragment)).toList();
    }

    private static List<String> namesOf(JsonNode items) {
        List<String> names = new ArrayList<>();
        items.forEach(item -> {
            String name = item.path("name").asString();
            names.add(name);
        });
        return names;
    }

    private static List<Integer> positionsOf(JsonNode items) {
        List<Integer> positions = new ArrayList<>();
        items.forEach(item -> {
            int position = item.path("position").asInt();
            positions.add(position);
        });
        return positions;
    }

    private static <T> Callable<T> gated(CountDownLatch ready, CountDownLatch start, Callable<T> action) {
        return () -> {
            ready.countDown();
            start.await();
            return action.call();
        };
    }

    private MockHttpServletRequestBuilder getColumns(Person owner, UUID listId) {
        return get(columnsPathOf(listId))
                .param("size", Integer.toString(PAGE_SIZE))
                .with(login(owner));
    }

    private MockHttpServletRequestBuilder postColumn(Person owner, UUID listId, String body) {
        return post(columnsPathOf(listId))
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private MockHttpServletRequestBuilder putColumn(Person owner, UUID listId, UUID columnId, String body) {
        return put(columnPathOf(listId, columnId))
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private MockHttpServletRequestBuilder deleteColumn(Person owner, UUID listId, UUID columnId) {
        return delete(columnPathOf(listId, columnId)).with(login(owner)).with(csrf());
    }

    private MockHttpServletRequestBuilder moveColumn(Person owner, UUID listId, UUID columnId, int target)
            throws Exception {
        return put(positionPathOf(listId, columnId))
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(positionBody(target));
    }

    private MockHttpServletRequestBuilder deleteList(Person owner, UUID listId) {
        return delete(LISTS_PATH + "/" + listId).with(login(owner)).with(csrf());
    }

    private static String columnsPathOf(UUID listId) {
        return COLUMNS_PATH.replace("{listId}", listId.toString());
    }

    private static String columnPathOf(UUID listId, UUID columnId) {
        return COLUMN_PATH.replace("{listId}", listId.toString()).replace("{columnId}", columnId.toString());
    }

    private static String positionPathOf(UUID listId, UUID columnId) {
        return POSITION_PATH.replace("{listId}", listId.toString()).replace("{columnId}", columnId.toString());
    }

    private static String positionBody(int targetPosition) throws Exception {
        return MAPPER.writeValueAsString(Map.of("targetPosition", targetPosition));
    }

    private static String nameBody(String name) throws Exception {
        return MAPPER.writeValueAsString(Map.of("name", name));
    }

    private TaskList taskListOf(Person owner, String name) {
        return taskListService().create(owner.id(), new TaskListDraft(name));
    }

    private TaskListService taskListService() {
        return bean(TaskListService.class);
    }

    private KanbanColumnService kanbanColumnService() {
        return bean(KanbanColumnService.class);
    }
}
