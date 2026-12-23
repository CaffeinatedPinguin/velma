package dev.velma.search;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import dev.velma.notes.Note;
import dev.velma.notes.NoteList;
import dev.velma.tags.Tag;
import dev.velma.tasks.Task;
import dev.velma.tasks.TaskDraft;
import dev.velma.tasks.TaskList;
import dev.velma.tasks.TaskListDraft;
import dev.velma.tasks.TaskListService;
import dev.velma.tasks.TaskService;
import dev.velma.testsupport.TestClock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class TaskSearchIntegrationTest extends SearchTestSupport {

    @AfterEach
    void clearClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void matchesTaskTitleAndDescriptionIgnoringCaseAndMarksArchivedTasks() throws Exception {
        // given
        Person owner = person("task-search-match-" + UUID.randomUUID());
        Task titled = task(owner, "KUPIĆ MLEKO", "lista", null, List.of(), null);
        Task described = task(owner, "Inne", "dokupić mleko", null, List.of(), null);
        Task archived = task(owner, "Stare mleko", "archiwum", null, List.of(), null);
        taskService().archive(owner.id(), archived.id());
        task(owner, "Bez trafienia", "zwykły opis", null, List.of(), null);

        // when
        JsonNode result = search(owner, "q", "mLeKo");

        // then
        assertThat(taskIds(result)).containsExactlyInAnyOrder(taskId(titled), taskId(described), taskId(archived));
        JsonNode archivedItem = taskItem(result, taskId(archived));
        boolean archivedFlag = archivedItem.path("archived").asBoolean();
        assertThat(archivedFlag).isTrue();
        JsonNode titledItem = taskItem(result, taskId(titled));
        boolean titledArchived = titledItem.path("archived").asBoolean();
        assertThat(titledArchived).isFalse();
    }

    @Test
    void returnsTaskListDueDayAndOverdueFlagAtReadTime() throws Exception {
        // given
        Person owner = person("task-search-overdue-" + UUID.randomUUID());
        TaskList list = taskList(owner, "Praca");
        TestClock clock = bean(TestClock.class);
        clock.pinAt(Instant.parse("2025-07-01T08:00:00Z"));
        Task deadline = task(owner, "Terminowa sprawa", null, list.id(), List.of(), LocalDateTime.of(2025, 7, 1, 9, 0));
        Task completed =
                task(owner, "Ukończona sprawa", null, list.id(), List.of(), LocalDateTime.of(2025, 7, 1, 9, 0));

        taskService().complete(owner.id(), completed.id());

        // when
        JsonNode result = search(owner, "q", "sprawa");

        // then
        JsonNode item = taskItem(result, taskId(deadline));
        boolean overdue = item.path("overdue").asBoolean();
        String dueDay = item.path("dueDay").asString();
        String listId = item.path("listId").asString();
        assertThat(overdue).isTrue();
        assertThat(dueDay).isEqualTo("2025-07-01");
        assertThat(listId).isEqualTo(taskListId(list));
        JsonNode completedItem = taskItem(result, taskId(completed));
        boolean completedOverdue = completedItem.path("overdue").asBoolean();
        assertThat(completedOverdue).isFalse();
    }

    @Test
    void wildcardAndQuoteCharactersAreMatchedLiterallyInTasksAndLists() throws Exception {
        // given
        Person owner = person("task-search-filters-" + UUID.randomUUID());
        Task percent = task(owner, "percent % task", null, null, List.of(), null);
        Task underscore = task(owner, "under_score", null, null, List.of(), null);
        Task backslash = task(owner, "path \\ task", null, null, List.of(), null);
        Task quote = task(owner, "quote ' task", null, null, List.of(), null);
        task(owner, "plain task", null, null, List.of(), null);
        TaskList percentList = taskList(owner, "list % name");
        taskList(owner, "list plain");
        taskList(owner, "list_name");

        // when
        JsonNode percentResult = search(owner, "q", "%");
        JsonNode underscoreResult = search(owner, "q", "_");
        JsonNode backslashResult = search(owner, "q", "\\");
        JsonNode quoteResult = search(owner, "q", "'");

        // then
        assertThat(taskIds(percentResult)).containsExactly(taskId(percent));
        assertThat(taskListIds(percentResult)).containsExactly(taskListId(percentList));
        assertThat(taskIds(underscoreResult)).containsExactly(taskId(underscore));
        assertThat(taskIds(backslashResult)).containsExactly(taskId(backslash));
        assertThat(taskIds(quoteResult)).containsExactly(taskId(quote));
    }

    @Test
    void combinesTaskTagFiltersWithAndAndKeepsUnknownTagsEmpty() throws Exception {
        // given
        Person owner = person("task-search-tags-" + UUID.randomUUID());
        Tag dom = tag(owner, "Dom");
        Tag praca = tag(owner, "Praca");
        Task both = task(owner, "Zadanie", "obie", null, tagIdsOf(dom, praca), null);
        Task onlyDom = task(owner, "Zadanie", "dom", null, tagIdsOf(dom), null);
        task(owner, "Zadanie", "praca", null, tagIdsOf(praca), null);

        // when
        JsonNode single = search(owner, "q", "#dom");
        JsonNode and = search(owner, "q", "#dom #praca");
        JsonNode unknown = search(owner, "q", "#dom #nieznany");
        JsonNode combined = search(owner, "q", "obie #dom");

        // then
        assertThat(taskIds(single)).containsExactlyInAnyOrder(taskId(both), taskId(onlyDom));
        assertThat(taskIds(and)).containsExactly(taskId(both));
        assertThat(taskIds(unknown)).isEmpty();
        assertThat(taskIds(combined)).containsExactly(taskId(both));
    }

    @Test
    void matchesTaskListNamesIgnoringCaseIncludingArchivedLists() throws Exception {
        // given
        Person owner = person("task-search-lists-" + UUID.randomUUID());
        TaskList alpha = taskList(owner, "Projekt Alfa");
        TaskList beta = taskList(owner, "projekt beta");
        TaskList archived = taskList(owner, "PROJEKT stary");
        taskLists().setArchived(owner.id(), archived.id(), true);
        taskList(owner, "Inne");

        // when
        JsonNode result = search(owner, "q", "pRoJeKt");

        // then
        assertThat(taskListIds(result)).containsExactly(taskListId(alpha), taskListId(beta), taskListId(archived));
        JsonNode archivedItem = taskListItem(result, taskListId(archived));
        boolean archivedFlag = archivedItem.path("archived").asBoolean();
        assertThat(archivedFlag).isTrue();
    }

    @Test
    void anotherPersonTasksListsAndTagsAreInvisible() throws Exception {
        // given
        Person owner = person("task-search-owner-" + UUID.randomUUID());
        Person other = person("task-search-other-" + UUID.randomUUID());
        Tag otherTag = tag(other, "obcy");
        TaskList otherList = taskList(other, "Needle list");
        Task otherTask = task(other, "Needle task", "cudza", otherList.id(), tagIdsOf(otherTag), null);

        // when
        JsonNode text = search(owner, "q", "needle");
        JsonNode byForeignList = search(owner, "q", "needle", "taskListId", taskListId(otherList));
        JsonNode byForeignTag = search(owner, "q", "#obcy");

        // then
        assertThat(otherTask.id()).isNotNull();
        assertThat(taskIds(text)).isEmpty();
        assertThat(taskListIds(text)).isEmpty();
        assertThat(taskIds(byForeignList)).isEmpty();
        assertThat(taskIds(byForeignTag)).isEmpty();
    }

    @Test
    void scopesTasksToListBeforeSortingAndLimit() throws Exception {
        // given
        Person owner = person("task-search-scope-" + UUID.randomUUID());
        TaskList ownList = taskList(owner, "Moja");
        TaskList otherList = taskList(owner, "Inna");
        TestClock clock = bean(TestClock.class);
        Instant earlier = Instant.parse("2025-07-01T10:00:00Z");
        clock.pinAt(earlier);
        Task local = task(owner, "Wspólne trafienie", null, ownList.id(), List.of(), null);
        clock.pinAt(earlier.plusSeconds(60));
        for (int index = 0; index < 21; index++) {
            task(owner, "Wspólne trafienie " + index, null, otherList.id(), List.of(), null);
        }

        // when
        JsonNode scoped = search(owner, "q", "trafienie", "taskListId", taskListId(ownList));
        JsonNode unlimited = search(owner, "q", "trafienie");

        // then
        assertThat(taskIds(scoped)).containsExactly(taskId(local));
        assertThat(taskIds(unlimited)).hasSize(20);
    }

    @Test
    void keepsNoteAndTaskListScopesIndependentWithMatchingTextInBothModules() throws Exception {
        // given
        Person owner = person("task-search-scopes-" + UUID.randomUUID());
        NoteList noteList = list(owner, "Notatki");
        Note listedNote = note(owner, "Wspólne", "notatka w liście", List.of(), noteList.id());
        Note inboxNote = note(owner, "Wspólne", "notatka w skrzynce");
        TaskList taskList = taskList(owner, "Zadania");
        Task listedTask = task(owner, "Wspólne", "zadanie w liście", taskList.id(), List.of(), null);
        Task inboxTask = task(owner, "Wspólne", "zadanie w skrzynce", null, List.of(), null);

        // when
        JsonNode noteScoped = search(owner, "q", "wspólne", "noteListId", idOf(noteList));
        JsonNode inboxScoped = search(owner, "q", "wspólne", "noteInbox", "true");
        JsonNode taskScoped = search(owner, "q", "wspólne", "taskListId", taskListId(taskList));
        JsonNode bothScoped =
                search(owner, "q", "wspólne", "noteListId", idOf(noteList), "taskListId", taskListId(taskList));

        // then
        assertThat(noteIds(noteScoped)).containsExactly(idOf(listedNote));
        assertThat(taskIds(noteScoped)).containsExactlyInAnyOrder(taskId(listedTask), taskId(inboxTask));
        assertThat(noteIds(inboxScoped)).containsExactly(idOf(inboxNote));
        assertThat(taskIds(inboxScoped)).containsExactlyInAnyOrder(taskId(listedTask), taskId(inboxTask));
        assertThat(taskIds(taskScoped)).containsExactly(taskId(listedTask));
        assertThat(noteIds(taskScoped)).containsExactlyInAnyOrder(idOf(listedNote), idOf(inboxNote));
        assertThat(noteIds(bothScoped)).containsExactly(idOf(listedNote));
        assertThat(taskIds(bothScoped)).containsExactly(taskId(listedTask));
    }

    @Test
    void unknownTagSkipsTaskQueryButKeepsTaskListTextMatchesAndTagsSection() throws Exception {
        // given
        Person owner = person("task-search-unknown-" + UUID.randomUUID());
        Tag matchingTag = tag(owner, "Wspólny");
        TaskList matchingList = taskList(owner, "Wspólny projekt");
        taskList(owner, "Inny");
        task(owner, "Wspólny", "z opisem", matchingList.id(), tagIdsOf(matchingTag), null);
        note(owner, "Wspólny", "treść", tagIdsOf(matchingTag));

        // when
        JsonNode result = search(owner, "q", "wspólny #nieznany");

        // then
        assertThat(noteIds(result)).isEmpty();
        assertThat(taskIds(result)).isEmpty();
        assertThat(taskListIds(result)).containsExactly(taskListId(matchingList));
        assertThat(tagIds(result)).containsExactly(idOf(matchingTag));
    }

    @Test
    void taskSearchIndexesExist() {
        // given
        String indexSql = "select count(*) from pg_indexes where indexname in"
                + " ('task_title_trgm_idx', 'task_description_trgm_idx', 'task_list_name_trgm_idx')";

        // when
        Long indexes = jdbc().sql(indexSql).query(Long.class).single();

        // then
        assertThat(indexes).isEqualTo(3L);
    }

    private TaskService taskService() {
        return bean(TaskService.class);
    }

    private TaskListService taskLists() {
        return bean(TaskListService.class);
    }

    private TaskList taskList(Person owner, String name) {
        return taskLists().create(owner.id(), new TaskListDraft(name));
    }

    private Task task(
            Person owner,
            String title,
            @Nullable String description,
            @Nullable UUID listId,
            List<UUID> tagIds,
            @Nullable LocalDateTime startAt) {
        TaskDraft draft =
                new TaskDraft(title, description, null, listId, tagIds, null, null, startAt, null, null, null, null);

        return taskService().create(owner.id(), draft);
    }

    private static String taskId(Task task) {
        return task.id().toString();
    }

    private static String taskListId(TaskList list) {
        return list.id().toString();
    }

    private static List<String> taskIds(JsonNode response) {
        List<String> ids = new ArrayList<>();
        for (JsonNode task : response.path("tasks")) {
            String id = task.path("id").asString();
            ids.add(id);
        }

        return ids;
    }

    private static List<String> taskListIds(JsonNode response) {
        List<String> ids = new ArrayList<>();
        for (JsonNode list : response.path("taskLists")) {
            String id = list.path("id").asString();
            ids.add(id);
        }

        return ids;
    }

    private static JsonNode taskItem(JsonNode response, String id) {
        for (JsonNode task : response.path("tasks")) {
            String taskId = task.path("id").asString();
            if (taskId.equals(id)) {
                return task;
            }
        }

        throw new AssertionError("The task " + id + " is missing from the search response.");
    }

    private static JsonNode taskListItem(JsonNode response, String id) {
        for (JsonNode list : response.path("taskLists")) {
            String listId = list.path("id").asString();
            if (listId.equals(id)) {
                return list;
            }
        }

        throw new AssertionError("The task list " + id + " is missing from the search response.");
    }
}
