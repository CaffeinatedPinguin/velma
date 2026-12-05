package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.util.ArrayList;
import java.util.Collections;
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
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class TaskListApiIntegrationTest extends SecurityIntegrationTest {

    private static final String LISTS_PATH = "/api/v1/task-lists";

    private static final String LIST_PATH = LISTS_PATH + "/{id}";

    private static final String POSITION_PATH = LIST_PATH + "/position";

    private static final int PAGE_SIZE = 100;

    private static final long WAIT_SECONDS = 120;

    private static final int INITIAL_PARALLEL_LISTS = 4;

    private static final int PARALLEL_CREATORS = 3;

    private static final int PARALLEL_LISTS_PER_CREATOR = 3;

    private static final int PARALLEL_MOVERS = 2;

    private static final int PARALLEL_DELETERS = 2;

    private static final int PARALLEL_THREADS = PARALLEL_CREATORS + PARALLEL_MOVERS + PARALLEL_DELETERS;

    private static final int PARALLEL_CREATED = PARALLEL_CREATORS * PARALLEL_LISTS_PER_CREATOR;

    private static final int PARALLEL_FINAL_LISTS = INITIAL_PARALLEL_LISTS - PARALLEL_DELETERS + PARALLEL_CREATED;

    private static final int PARALLEL_REQUESTS = PARALLEL_CREATED + PARALLEL_MOVERS + PARALLEL_DELETERS;

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @Test
    void aNewPersonHasNoTaskLists() throws Exception {
        // given
        Person owner = person("task-list-" + UUID.randomUUID());
        MockHttpServletRequestBuilder request = getLists(owner, false);

        // when
        MvcResult result = perform(request);

        // then
        JsonNode page = bodyJson(result);
        long totalElements = page.path("totalElements").asLong();
        int items = page.path("items").size();
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(totalElements).isZero();
        assertThat(items).isZero();
    }

    @Test
    void createsAListAtTheEndWithItsLocation() throws Exception {
        // given
        Person owner = person("task-list-" + UUID.randomUUID());
        taskListOf(owner, "Pierwsza");
        String body = nameBody("  Druga  ");
        MockHttpServletRequestBuilder request = postList(owner, body);

        // when
        MvcResult result = perform(request);

        // then
        JsonNode response = bodyJson(result);
        String id = response.path("id").asString();
        String name = response.path("name").asString();
        int position = response.path("position").asInt();
        boolean archived = response.path("archived").asBoolean();
        assertThat(statusOf(result)).isEqualTo(201);
        assertThat(name).isEqualTo("Druga");
        assertThat(position).isEqualTo(2);
        assertThat(archived).isFalse();
        assertThat(headerOf(result, HttpHeaders.LOCATION)).isEqualTo(LISTS_PATH + "/" + id);
    }

    @Test
    void rejectsABlankAndAnOversizedNameWithANamePointer() throws Exception {
        // given
        Person owner = person("task-list-" + UUID.randomUUID());
        String tooLong = "a".repeat(TaskListNames.NAME_MAX_LENGTH + 1);
        List<String> invalid = List.of("", "   ", tooLong);

        // when
        for (String name : invalid) {
            String body = nameBody(name);
            MockHttpServletRequestBuilder request = postList(owner, body);
            MvcResult result = perform(request);

            // then
            JsonNode response = bodyJson(result);
            String pointer = response.path("errors").path(0).path("pointer").asString();
            assertThat(statusOf(result)).as("name '%s'", name).isEqualTo(400);
            assertThat(pointer).as("name '%s'", name).isEqualTo("/name");
        }
    }

    @Test
    void countsTheNameInCodePoints() throws Exception {
        // given
        Person owner = person("task-list-" + UUID.randomUUID());
        String emoji = new String(Character.toChars(0x1F600));
        String atLimit = emoji.repeat(TaskListNames.NAME_MAX_LENGTH);
        String overLimit = emoji.repeat(TaskListNames.NAME_MAX_LENGTH + 1);
        MockHttpServletRequestBuilder atLimitRequest = postList(owner, nameBody(atLimit));
        MockHttpServletRequestBuilder overLimitRequest = postList(owner, nameBody(overLimit));

        // when
        MvcResult accepted = perform(atLimitRequest);
        MvcResult rejected = perform(overLimitRequest);

        // then
        JsonNode rejection = bodyJson(rejected);
        String pointer = rejection.path("errors").path(0).path("pointer").asString();
        assertThat(statusOf(accepted)).isEqualTo(201);
        assertThat(statusOf(rejected)).isEqualTo(400);
        assertThat(pointer).isEqualTo("/name");
    }

    @Test
    void deletingAListAnswersNoContentThenNotFoundAndClosesTheGap() throws Exception {
        // given
        Person owner = person("task-list-" + UUID.randomUUID());
        TaskList first = taskListOf(owner, "Pierwsza");
        TaskList second = taskListOf(owner, "Druga");
        TaskList archived = taskListOf(owner, "Archiwalna");
        taskListOf(owner, "Czwarta");
        taskListService().setArchived(owner.id(), archived.id(), true);
        UUID secondId = second.id();
        MockHttpServletRequestBuilder deletion = deleteList(owner, secondId);
        MockHttpServletRequestBuilder read = getList(owner, secondId);

        // when
        MvcResult deleted = perform(deletion);
        MvcResult afterDelete = perform(read);
        MvcResult secondDelete = perform(deleteList(owner, secondId));

        // then
        JsonNode activeItems = items(owner, false);
        JsonNode archivedItems = items(owner, true);
        List<String> names = namesOf(activeItems);
        List<String> archivedNames = namesOf(archivedItems);
        List<Integer> positions = positionsOf(activeItems);
        Optional<TaskList> stored = taskListService().find(owner.id(), first.id());
        assertThat(statusOf(deleted)).isEqualTo(204);
        assertThat(statusOf(afterDelete)).isEqualTo(404);
        assertThat(statusOf(secondDelete)).isEqualTo(404);
        assertThat(names).containsExactly("Pierwsza", "Czwarta");
        assertThat(archivedNames).containsExactly("Archiwalna");
        assertThat(positions).containsExactly(1, 3);
        assertThat(allPositions(owner)).isEqualTo(dense(3));
        assertThat(stored).isPresent();
    }

    @Test
    void movingAListRenumbersTheCatalogIncludingAnArchivedList() throws Exception {
        // given
        Person owner = person("task-list-" + UUID.randomUUID());
        taskListOf(owner, "Pierwsza");
        TaskList archived = taskListOf(owner, "Druga");
        taskListOf(owner, "Trzecia");
        TaskList fourth = taskListOf(owner, "Czwarta");
        taskListService().setArchived(owner.id(), archived.id(), true);
        MockHttpServletRequestBuilder request = moveList(owner, fourth.id(), 1);

        // when
        MvcResult result = perform(request);

        // then
        JsonNode response = bodyJson(result);
        JsonNode activeItems = items(owner, false);
        JsonNode archivedItems = items(owner, true);
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(namesOf(response)).containsExactly("Czwarta", "Pierwsza", "Druga", "Trzecia");
        assertThat(positionsOf(response)).containsExactly(1, 2, 3, 4);
        assertThat(namesOf(activeItems)).containsExactly("Czwarta", "Pierwsza", "Trzecia");
        assertThat(positionsOf(activeItems)).containsExactly(1, 2, 4);
        assertThat(namesOf(archivedItems)).containsExactly("Druga");
        assertThat(allPositions(owner)).isEqualTo(dense(4));
    }

    @Test
    void clampsATargetAboveTheCatalogSizeAndRejectsNonPositiveTargets() throws Exception {
        // given
        Person owner = person("task-list-" + UUID.randomUUID());
        TaskList first = taskListOf(owner, "Pierwsza");
        taskListOf(owner, "Druga");
        UUID firstId = first.id();

        // when
        MvcResult clamped = perform(moveList(owner, firstId, 999));
        MvcResult zero = perform(moveList(owner, firstId, 0));
        MvcResult negative = perform(moveList(owner, firstId, -5));

        // then
        JsonNode clampedBody = bodyJson(clamped);
        JsonNode zeroBody = bodyJson(zero);
        JsonNode itemsAfterClamp = items(owner, false);
        String movedId = clampedBody.path(1).path("id").asString();
        int movedPosition = clampedBody.path(1).path("position").asInt();
        String code = zeroBody.path("code").asString();
        String pointer = zeroBody.path("errors").path(0).path("pointer").asString();
        String expectedId = first.id().toString();
        assertThat(statusOf(clamped)).isEqualTo(200);
        assertThat(movedId).isEqualTo(expectedId);
        assertThat(movedPosition).isEqualTo(2);
        assertThat(positionsOf(itemsAfterClamp)).containsExactly(1, 2);
        assertThat(statusOf(zero)).isEqualTo(400);
        assertThat(statusOf(negative)).isEqualTo(400);
        assertThat(code).isEqualTo(TaskError.TASK_LIST_POSITION_INVALID.getCode());
        assertThat(pointer).isEqualTo("/targetPosition");
    }

    @Test
    void archivesAndRestoresAListAndFiltersTheCatalog() throws Exception {
        // given
        Person owner = person("task-list-" + UUID.randomUUID());
        taskListOf(owner, "Pierwsza");
        TaskList second = taskListOf(owner, "Druga");
        taskListOf(owner, "Trzecia");
        UUID secondId = second.id();
        String archiveBody = "{\"archived\":true}";
        String restoreBody = "{\"archived\":false}";

        // when
        MvcResult archived = perform(patchList(owner, secondId, archiveBody));
        MvcResult active = perform(getLists(owner, false));
        MvcResult archivedPage = perform(getLists(owner, true));
        MvcResult restored = perform(patchList(owner, secondId, restoreBody));
        MvcResult restoredPage = perform(getLists(owner, false));
        MvcResult missing = perform(patchList(owner, secondId, "{}"));

        // then
        JsonNode archivedBody = bodyJson(archived);
        JsonNode activeBody = bodyJson(active);
        JsonNode archivedPageBody = bodyJson(archivedPage);
        JsonNode restoredBody = bodyJson(restored);
        JsonNode restoredPageBody = bodyJson(restoredPage);
        JsonNode activeItems = activeBody.path("items");
        JsonNode archivedItems = archivedPageBody.path("items");
        JsonNode restoredItems = restoredPageBody.path("items");
        boolean archivedFlag = archivedBody.path("archived").asBoolean();
        int archivedPosition = archivedBody.path("position").asInt();
        boolean restoredFlag = restoredBody.path("archived").asBoolean();
        assertThat(statusOf(archived)).isEqualTo(200);
        assertThat(archivedFlag).isTrue();
        assertThat(archivedPosition).isEqualTo(2);
        assertThat(namesOf(activeItems)).containsExactly("Pierwsza", "Trzecia");
        assertThat(namesOf(archivedItems)).containsExactly("Druga");
        assertThat(statusOf(restored)).isEqualTo(200);
        assertThat(restoredFlag).isFalse();
        assertThat(namesOf(restoredItems)).containsExactly("Pierwsza", "Druga", "Trzecia");
        assertThat(statusOf(missing)).isEqualTo(400);
    }

    @Test
    void anotherPersonsListAnswersNotFoundOnEveryOperation() throws Exception {
        // given
        Person owner = person("task-list-owner-" + UUID.randomUUID());
        Person other = person("task-list-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Wlasna");
        UUID listId = list.id();
        String renameBody = nameBody("Przejeta");
        String archiveBody = "{\"archived\":true}";

        // when
        MvcResult read = perform(getList(other, listId));
        MvcResult rename = perform(putList(other, listId, renameBody));
        MvcResult archive = perform(patchList(other, listId, archiveBody));
        MvcResult move = perform(moveList(other, listId, 1));
        MvcResult delete = perform(deleteList(other, listId));

        // then
        TaskList unchanged = taskListService().get(owner.id(), listId);
        assertThat(statusOf(read)).isEqualTo(404);
        assertThat(statusOf(rename)).isEqualTo(404);
        assertThat(statusOf(archive)).isEqualTo(404);
        assertThat(statusOf(move)).isEqualTo(404);
        assertThat(statusOf(delete)).isEqualTo(404);
        assertThat(unchanged.name()).isEqualTo("Wlasna");
        assertThat(unchanged.archived()).isFalse();
        assertThat(unchanged.position()).isEqualTo(1);
    }

    @Test
    void parallelWritesKeepDensePositions() throws Exception {
        // given
        Person owner = person("task-list-parallel-" + UUID.randomUUID());
        TaskList first = taskListOf(owner, "A");
        TaskList second = taskListOf(owner, "B");
        TaskList third = taskListOf(owner, "C");
        TaskList fourth = taskListOf(owner, "D");
        taskListService().setArchived(owner.id(), second.id(), true);
        UUID firstId = first.id();
        UUID secondId = second.id();
        UUID thirdId = third.id();
        UUID fourthId = fourth.id();
        CountDownLatch ready = new CountDownLatch(PARALLEL_THREADS);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(PARALLEL_THREADS);
        try {
            List<Callable<List<Integer>>> tasks = new ArrayList<>(createBatches(owner, ready, start));
            tasks.add(gated(ready, start, () -> single(moveOnce(owner, firstId, 4))));
            tasks.add(gated(ready, start, () -> single(moveOnce(owner, secondId, 1))));
            tasks.add(gated(ready, start, () -> single(deleteOnce(owner, thirdId))));
            tasks.add(gated(ready, start, () -> single(deleteOnce(owner, fourthId))));
            List<Future<List<Integer>>> futures = new ArrayList<>();
            for (Callable<List<Integer>> task : tasks) {
                futures.add(executor.submit(task));
            }

            // when
            assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            List<Integer> statuses = new ArrayList<>();
            for (Future<List<Integer>> future : futures) {
                statuses.addAll(future.get(WAIT_SECONDS, TimeUnit.SECONDS));
            }

            // then
            List<Integer> positions = allPositions(owner);
            int created = Collections.frequency(statuses, 201);
            int moved = Collections.frequency(statuses, 200);
            int deleted = Collections.frequency(statuses, 204);
            assertThat(statuses).hasSize(PARALLEL_REQUESTS);
            assertThat(statuses).doesNotContain(500);
            assertThat(created).isEqualTo(PARALLEL_CREATED);
            assertThat(moved).isEqualTo(PARALLEL_MOVERS);
            assertThat(deleted).isEqualTo(PARALLEL_DELETERS);
            assertThat(positions).isEqualTo(dense(PARALLEL_FINAL_LISTS));
        } finally {
            executor.shutdownNow();
        }
    }

    private List<Callable<List<Integer>>> createBatches(Person owner, CountDownLatch ready, CountDownLatch start) {
        List<Callable<List<Integer>>> batches = new ArrayList<>();
        for (int batch = 0; batch < PARALLEL_CREATORS; batch++) {
            int index = batch;
            batches.add(gated(ready, start, () -> createBatch(owner, index)));
        }
        return batches;
    }

    private List<Integer> createBatch(Person owner, int batch) throws Exception {
        List<Integer> statuses = new ArrayList<>();
        for (int item = 0; item < PARALLEL_LISTS_PER_CREATOR; item++) {
            String name = "Nowa-" + batch + "-" + item;
            String body = nameBody(name);
            MockHttpServletRequestBuilder request = postList(owner, body);
            MvcResult result = perform(request);
            statuses.add(statusOf(result));
        }
        return statuses;
    }

    private int moveOnce(Person owner, UUID id, int targetPosition) throws Exception {
        MockHttpServletRequestBuilder request = moveList(owner, id, targetPosition);
        MvcResult result = perform(request);
        return statusOf(result);
    }

    private int deleteOnce(Person owner, UUID id) throws Exception {
        MockHttpServletRequestBuilder request = deleteList(owner, id);
        MvcResult result = perform(request);
        return statusOf(result);
    }

    private JsonNode items(Person owner, boolean archived) throws Exception {
        MockHttpServletRequestBuilder request = getLists(owner, archived);
        MvcResult result = perform(request);
        assertThat(statusOf(result)).isEqualTo(200);
        return bodyJson(result).path("items");
    }

    /** The positions across both filters; dense 1..N means active and archived lists share one range. */
    private List<Integer> allPositions(Person owner) throws Exception {
        JsonNode active = items(owner, false);
        JsonNode archivedItems = items(owner, true);
        List<Integer> positions = new ArrayList<>(positionsOf(active));
        positions.addAll(positionsOf(archivedItems));
        positions.sort(Integer::compareTo);
        return positions;
    }

    private JsonNode bodyJson(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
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

    private static List<Integer> dense(int size) {
        List<Integer> positions = new ArrayList<>();
        for (int position = 1; position <= size; position++) {
            positions.add(position);
        }
        return positions;
    }

    private static List<Integer> single(int status) {
        return List.of(status);
    }

    private static <T> Callable<T> gated(CountDownLatch ready, CountDownLatch start, Callable<T> action) {
        return () -> {
            ready.countDown();
            start.await();
            return action.call();
        };
    }

    private TaskList taskListOf(Person owner, String name) {
        return taskListService().create(owner.id(), new TaskListDraft(name));
    }

    private TaskListService taskListService() {
        return bean(TaskListService.class);
    }

    private MockHttpServletRequestBuilder getLists(Person owner, boolean archived) {
        return get(LISTS_PATH)
                .param("size", Integer.toString(PAGE_SIZE))
                .param("archived", Boolean.toString(archived))
                .with(login(owner));
    }

    private MockHttpServletRequestBuilder postList(Person owner, String body) {
        return post(LISTS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private MockHttpServletRequestBuilder getList(Person owner, UUID id) {
        String path = pathOf(id);
        return get(path).with(login(owner));
    }

    private MockHttpServletRequestBuilder putList(Person owner, UUID id, String body) {
        String path = pathOf(id);
        return put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private MockHttpServletRequestBuilder patchList(Person owner, UUID id, String body) {
        String path = pathOf(id);
        return patch(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private MockHttpServletRequestBuilder deleteList(Person owner, UUID id) {
        String path = pathOf(id);
        return delete(path).with(login(owner)).with(csrf());
    }

    private MockHttpServletRequestBuilder moveList(Person owner, UUID id, int targetPosition) throws Exception {
        String path = POSITION_PATH.replace("{id}", id.toString());
        String body = positionBody(targetPosition);
        return put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private static String pathOf(UUID id) {
        return LIST_PATH.replace("{id}", id.toString());
    }

    private static String positionBody(int targetPosition) throws Exception {
        return MAPPER.writeValueAsString(Map.of("targetPosition", targetPosition));
    }

    private static String nameBody(String name) throws Exception {
        return MAPPER.writeValueAsString(Map.of("name", name));
    }
}
