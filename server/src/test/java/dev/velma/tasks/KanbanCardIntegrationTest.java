package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.identity.profile.ProfileService;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.LockSupport;
import javax.sql.DataSource;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** The kanban cards of the tasks of one person (ADR 0003, ADR 0004). */
@ExtendWith(OutputCaptureExtension.class)
class KanbanCardIntegrationTest extends SecurityIntegrationTest {

    private static final String LISTS_PATH = "/api/v1/task-lists";

    private static final String TASKS_PATH = "/api/v1/tasks";

    private static final String CARD_PATH = TASKS_PATH + "/{id}/kanban-card";

    private static final String COLUMN_PATH = LISTS_PATH + "/{listId}/kanban-columns/{columnId}";

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final long WAIT_SECONDS = 120;

    private static final int COLUMN_LOCK_WAITERS = 2;

    private static final long LOCK_POLL_MILLIS = 20;

    private static final long LOCK_WAIT_SECONDS = 30;

    @Test
    void rejectsAColumnThatIsMissingForeignOrOfAnotherList() throws Exception {
        // given
        Person owner = person("kanban-card-" + UUID.randomUUID());
        Person other = person("kanban-card-other-" + UUID.randomUUID());
        TaskList first = taskListOf(owner, "Pierwsza");
        TaskList second = taskListOf(owner, "Druga");
        TaskList foreignList = taskListOf(other, "Cudza");
        KanbanColumn own = columnOf(owner, first.id(), "Wlasna");
        KanbanColumn sibling = columnOf(owner, second.id(), "Siostra");
        KanbanColumn foreign = columnOf(other, foreignList.id(), "Cudza");
        UUID firstListId = first.id();
        UUID ownId = own.id();
        UUID siblingId = sibling.id();
        UUID foreignId = foreign.id();

        // when
        MvcResult ofAnotherList = createCard(owner, "A", firstListId, siblingId);
        MvcResult missing = createCard(owner, "B", firstListId, UUID.randomUUID());
        MvcResult ofAnotherPerson = createCard(owner, "C", firstListId, foreignId);
        MvcResult inInbox = createCard(owner, "D", null, ownId);
        MvcResult valid = createCard(owner, "E", firstListId, ownId);
        CardView card = cardOf(valid);
        MvcResult updateToSibling = updateCard(owner, card.id(), "E", firstListId, siblingId);

        // then
        long stored = storedTasks(owner);
        assertRejected(ofAnotherList);
        assertRejected(missing);
        assertRejected(ofAnotherPerson);
        assertRejected(inInbox);
        assertRejected(updateToSibling);
        assertThat(stored).isEqualTo(1L);
        JsonNode readBack = read(owner, card.id());
        CardView unchanged = cardOf(readBack);
        assertThat(unchanged.kanbanColumnId()).isEqualTo(ownId);
    }

    @Test
    void appendsACreatedOrEditedCardAtTheEnd() throws Exception {
        // given
        Person owner = person("kanban-card-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn first = columnOf(owner, list.id(), "A");
        KanbanColumn second = columnOf(owner, list.id(), "B");
        UUID listId = list.id();
        UUID firstColumn = first.id();
        UUID secondColumn = second.id();
        CardView firstCard = cardOf(createCard(owner, "A1", listId, firstColumn));
        CardView secondCard = cardOf(createCard(owner, "A2", listId, firstColumn));
        CardView noColumn = cardOf(createCard(owner, "Wolne", listId, null));
        CardView otherColumn = cardOf(createCard(owner, "B1", listId, secondColumn));

        // when
        MvcResult edited = updateCard(owner, noColumn.id(), "Wolne", listId, firstColumn);

        // then
        assertCard(firstCard, firstColumn, 1);
        assertCard(secondCard, firstColumn, 2);
        assertCard(otherColumn, secondColumn, 1);
        assertThat(noColumn.kanbanColumnId()).isNull();
        assertThat(noColumn.kanbanPosition()).isNull();
        assertCard(cardOf(edited), firstColumn, 3);
        List<UUID> order = cardIdsIn(firstColumn);
        assertThat(order).containsExactly(firstCard.id(), secondCard.id(), noColumn.id());
    }

    @Test
    void aCardMoveReturnsTheDueDayOfTheEffectiveZone() throws Exception {
        // given
        Person owner = person("kanban-card-due-day-" + UUID.randomUUID());
        ProfileService profiles = bean(ProfileService.class);
        profiles.setTimeZone(owner.id(), "Europe/Warsaw");
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn column = columnOf(owner, list.id(), "A");
        UUID listId = list.id();
        UUID columnId = column.id();
        MvcResult created = createCard(owner, "Karta", listId, null);
        CardView task = cardOf(created);
        UUID taskId = task.id();
        MvcResult scheduled = updateCard(
                owner, taskId, "Karta", listId, null, "startAt", "2025-07-01T21:00", "zone", "America/New_York");
        assertThat(statusOf(scheduled)).isEqualTo(200);

        // when
        MvcResult moved = moveCard(owner, taskId, columnId, 1);

        // then
        String movedDueDay = bodyJson(moved).path("dueDay").asString();
        JsonNode readBack = read(owner, taskId);
        String readDueDay = readBack.path("dueDay").asString();
        assertThat(statusOf(moved)).isEqualTo(200);
        assertThat(movedDueDay).isEqualTo("2025-07-02");
        assertThat(readDueDay).isEqualTo("2025-07-02");
    }

    @Test
    void movesACardWithinAndBetweenColumnsKeepingDensePositions() throws Exception {
        // given
        Person owner = person("kanban-card-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn source = columnOf(owner, list.id(), "A");
        KanbanColumn target = columnOf(owner, list.id(), "B");
        UUID listId = list.id();
        UUID sourceId = source.id();
        UUID targetId = target.id();
        CardView first = cardOf(createCard(owner, "A1", listId, sourceId));
        CardView second = cardOf(createCard(owner, "A2", listId, sourceId));
        CardView moving = cardOf(createCard(owner, "A3", listId, sourceId));
        CardView targetFirst = cardOf(createCard(owner, "B1", listId, targetId));
        CardView targetSecond = cardOf(createCard(owner, "B2", listId, targetId));

        // when
        MvcResult toTheStart = moveCard(owner, moving.id(), sourceId, 1);

        // then
        assertCard(cardOf(toTheStart), sourceId, 1);
        assertThat(cardIdsIn(sourceId)).containsExactly(moving.id(), first.id(), second.id());
        assertThat(positionsIn(sourceId)).containsExactly(1, 2, 3);

        // when
        MvcResult betweenColumns = moveCard(owner, moving.id(), targetId, 2);

        // then
        assertCard(cardOf(betweenColumns), targetId, 2);
        assertThat(cardIdsIn(sourceId)).containsExactly(first.id(), second.id());
        assertThat(positionsIn(sourceId)).containsExactly(1, 2);
        assertThat(cardIdsIn(targetId)).containsExactly(targetFirst.id(), moving.id(), targetSecond.id());

        // when
        MvcResult clampedToTheEnd = moveCard(owner, moving.id(), targetId, 99);

        // then
        assertCard(cardOf(clampedToTheEnd), targetId, 3);
        assertThat(cardIdsIn(targetId)).containsExactly(targetFirst.id(), targetSecond.id(), moving.id());

        // when
        MvcResult clampedToTheStart = moveCard(owner, moving.id(), targetId, 0);

        // then
        assertCard(cardOf(clampedToTheStart), targetId, 1);
        assertThat(cardIdsIn(targetId)).containsExactly(moving.id(), targetFirst.id(), targetSecond.id());
        assertThat(positionsIn(targetId)).containsExactly(1, 2, 3);

        // when the smallest int must clamp to the start without overflowing
        MvcResult clampedFromIntMin = moveCard(owner, moving.id(), targetId, Integer.MIN_VALUE);

        // then
        assertCard(cardOf(clampedFromIntMin), targetId, 1);
        assertThat(cardIdsIn(targetId)).containsExactly(moving.id(), targetFirst.id(), targetSecond.id());
        assertThat(positionsIn(targetId)).containsExactly(1, 2, 3);
    }

    @Test
    void aNullColumnRemovesTheCardAndCompactsTheColumn() throws Exception {
        // given
        Person owner = person("kanban-card-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn column = columnOf(owner, list.id(), "A");
        UUID listId = list.id();
        UUID columnId = column.id();
        CardView first = cardOf(createCard(owner, "A1", listId, columnId));
        CardView removing = cardOf(createCard(owner, "A2", listId, columnId));
        CardView last = cardOf(createCard(owner, "A3", listId, columnId));

        // when
        MvcResult removed = moveCard(owner, removing.id(), null, 1);
        MvcResult again = moveCard(owner, removing.id(), null, 5);

        // then
        assertNoCard(cardOf(removed));
        assertNoCard(cardOf(again));
        assertThat(cardIdsIn(columnId)).containsExactly(first.id(), last.id());
        assertThat(positionsIn(columnId)).containsExactly(1, 2);
    }

    @Test
    void completionRemovesTheCardAndReopenReturnsItToTheEndOfTheSameColumn() throws Exception {
        // given
        Person owner = person("kanban-card-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn column = columnOf(owner, list.id(), "A");
        UUID listId = list.id();
        UUID columnId = column.id();
        CardView first = cardOf(createCard(owner, "A1", listId, columnId));
        CardView completed = cardOf(createCard(owner, "A2", listId, columnId));
        CardView last = cardOf(createCard(owner, "A3", listId, columnId));

        // when
        MvcResult completedResult = state(owner, completed.id(), "complete");

        // then
        CardView completedCard = cardOf(completedResult);
        assertThat(completedCard.kanbanColumnId()).isEqualTo(columnId);
        assertThat(completedCard.kanbanPosition()).isNull();
        assertThat(cardIdsIn(columnId)).containsExactly(first.id(), last.id());
        assertThat(positionsIn(columnId)).containsExactly(1, 2);

        // when
        MvcResult reopenedResult = state(owner, completed.id(), "reopen");

        // then
        CardView reopened = cardOf(reopenedResult);
        assertThat(reopened.kanbanColumnId()).isEqualTo(columnId);
        assertThat(reopened.kanbanPosition()).isEqualTo(3);
        assertThat(cardIdsIn(columnId)).containsExactly(first.id(), last.id(), completed.id());
    }

    @Test
    void archivingRemovesTheCardAndRestoringReturnsItToTheEndOfTheSameColumn() throws Exception {
        // given
        Person owner = person("kanban-card-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn column = columnOf(owner, list.id(), "A");
        UUID listId = list.id();
        UUID columnId = column.id();
        CardView archived = cardOf(createCard(owner, "A1", listId, columnId));
        CardView remains = cardOf(createCard(owner, "A2", listId, columnId));

        // when
        MvcResult archivedResult = state(owner, archived.id(), "archive");

        // then
        CardView archivedCard = cardOf(archivedResult);
        assertThat(archivedCard.kanbanColumnId()).isEqualTo(columnId);
        assertThat(archivedCard.kanbanPosition()).isNull();
        assertThat(cardIdsIn(columnId)).containsExactly(remains.id());
        assertThat(positionsIn(columnId)).containsExactly(1);

        // when
        MvcResult restoredResult = state(owner, archived.id(), "restore");

        // then
        CardView restored = cardOf(restoredResult);
        assertThat(restored.kanbanPosition()).isEqualTo(2);
        assertThat(cardIdsIn(columnId)).containsExactly(remains.id(), archived.id());
    }

    @Test
    void aRestoredCompletedTaskStaysOutOfTheColumnUntilItIsReopened() throws Exception {
        // given
        Person owner = person("kanban-card-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn column = columnOf(owner, list.id(), "A");
        UUID listId = list.id();
        UUID columnId = column.id();
        CardView task = cardOf(createCard(owner, "A1", listId, columnId));
        state(owner, task.id(), "complete");

        // when
        MvcResult archived = state(owner, task.id(), "archive");
        MvcResult restored = state(owner, task.id(), "restore");
        MvcResult reopened = state(owner, task.id(), "reopen");

        // then
        CardView archivedCard = cardOf(archived);
        assertThat(archivedCard.kanbanPosition()).isNull();
        CardView restoredCard = cardOf(restored);
        assertThat(restoredCard.completed()).isTrue();
        assertThat(restoredCard.kanbanPosition()).isNull();
        CardView reopenedCard = cardOf(reopened);
        assertThat(reopenedCard.kanbanPosition()).isEqualTo(1);
    }

    @Test
    void changingTheListDetachesTheCardAndCompactsTheSourceColumn() throws Exception {
        // given
        Person owner = person("kanban-card-" + UUID.randomUUID());
        TaskList sourceList = taskListOf(owner, "Zrodlo");
        TaskList targetList = taskListOf(owner, "Cel");
        KanbanColumn column = columnOf(owner, sourceList.id(), "A");
        UUID sourceListId = sourceList.id();
        UUID targetListId = targetList.id();
        UUID columnId = column.id();
        CardView moving = cardOf(createCard(owner, "A1", sourceListId, columnId));
        CardView remains = cardOf(createCard(owner, "A2", sourceListId, columnId));

        // when
        MvcResult moved = updateCard(owner, moving.id(), "A1", targetListId, null);

        // then
        CardView updated = cardOf(moved);
        assertThat(updated.listId()).isEqualTo(targetListId);
        assertThat(updated.kanbanColumnId()).isNull();
        assertThat(updated.kanbanPosition()).isNull();
        assertThat(cardIdsIn(columnId)).containsExactly(remains.id());
        assertThat(positionsIn(columnId)).containsExactly(1);
    }

    @Test
    void deletingTheColumnMovesItsCardsToNoColumn() throws Exception {
        // given
        Person owner = person("kanban-card-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn column = columnOf(owner, list.id(), "A");
        UUID listId = list.id();
        UUID columnId = column.id();
        CardView open = cardOf(createCard(owner, "A1", listId, columnId));
        CardView completed = cardOf(createCard(owner, "A2", listId, columnId));
        state(owner, completed.id(), "complete");

        // when
        MvcResult deleted = deleteColumn(owner, listId, columnId);
        MvcResult reopened = state(owner, completed.id(), "reopen");

        // then
        assertThat(statusOf(deleted)).isEqualTo(204);
        JsonNode openRead = read(owner, open.id());
        CardView openCard = cardOf(openRead);
        assertNoCard(openCard);
        JsonNode completedRead = read(owner, completed.id());
        CardView completedCard = cardOf(completedRead);
        assertNoCard(completedCard);
        CardView reopenedCard = cardOf(reopened);
        assertNoCard(reopenedCard);
        assertThat(cardIdsIn(columnId)).isEmpty();
    }

    @Test
    void movingACompletedOrArchivedCardIsAConflict() throws Exception {
        // given
        Person owner = person("kanban-card-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn column = columnOf(owner, list.id(), "A");
        UUID listId = list.id();
        UUID columnId = column.id();
        CardView completed = cardOf(createCard(owner, "A1", listId, columnId));
        CardView archived = cardOf(createCard(owner, "A2", listId, columnId));
        state(owner, completed.id(), "complete");
        state(owner, archived.id(), "archive");

        // when
        MvcResult completedMove = moveCard(owner, completed.id(), columnId, 1);
        MvcResult archivedMove = moveCard(owner, archived.id(), null, 1);

        // then
        assertThat(statusOf(completedMove)).isEqualTo(409);
        assertThat(errorCodeOf(completedMove)).isEqualTo(TaskError.TASK_NOT_ACTIVE.getCode());
        assertThat(statusOf(archivedMove)).isEqualTo(409);
        assertThat(errorCodeOf(archivedMove)).isEqualTo(TaskError.TASK_NOT_ACTIVE.getCode());
    }

    @Test
    void theDatabaseRejectsAPositionOnAClosedCardAndAColumnOfAnotherList() {
        // given
        Person owner = person("kanban-card-schema-" + UUID.randomUUID());
        TaskList ownList = taskListOf(owner, "Wlasna");
        TaskList otherList = taskListOf(owner, "Inna");
        KanbanColumn ownColumn = columnOf(owner, ownList.id(), "A");
        KanbanColumn otherColumn = columnOf(owner, otherList.id(), "B");
        UUID ownerId = owner.id().value();
        UUID ownListId = ownList.id();
        UUID ownColumnId = ownColumn.id();
        UUID otherColumnId = otherColumn.id();

        // when
        // then
        assertThatThrownBy(() -> insertCompletedCard(ownerId, ownListId, ownColumnId, 1))
                .as("a completed task cannot keep a card position")
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(() -> insertOpenCard(ownerId, ownListId, otherColumnId, 1))
                .as("a card column must belong to the task list")
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void aForeignOrMissingTaskAndAForeignColumnDoNotLeak() throws Exception {
        // given
        Person owner = person("kanban-card-owner-" + UUID.randomUUID());
        Person other = person("kanban-card-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        TaskList otherList = taskListOf(other, "Cudza");
        KanbanColumn column = columnOf(owner, list.id(), "A");
        KanbanColumn foreignColumn = columnOf(other, otherList.id(), "Cudza");
        UUID otherListId = otherList.id();
        UUID listId = list.id();
        UUID columnId = column.id();
        UUID foreignColumnId = foreignColumn.id();
        CardView foreignTask = cardOf(createCard(other, "Cudze", otherListId, null));
        CardView ownTask = cardOf(createCard(owner, "A1", listId, columnId));

        // when
        MvcResult foreign = moveCard(owner, foreignTask.id(), null, 1);
        MvcResult missing = moveCard(owner, UUID.randomUUID(), columnId, 1);
        MvcResult foreignTarget = moveCard(owner, ownTask.id(), foreignColumnId, 1);

        // then
        assertThat(statusOf(foreign)).isEqualTo(404);
        assertThat(statusOf(missing)).isEqualTo(404);
        assertThat(statusOf(foreignTarget)).isEqualTo(400);
        assertThat(errorCodeOf(foreignTarget)).isEqualTo(TaskError.KANBAN_COLUMN_NOT_IN_LIST.getCode());
        assertThat(pointerOf(foreignTarget)).isEqualTo("/kanbanColumnId");
        JsonNode readBack = read(owner, ownTask.id());
        CardView unchanged = cardOf(readBack);
        assertThat(unchanged.kanbanColumnId()).isEqualTo(columnId);
    }

    @Test
    void parallelMovesWaitForTheColumnLockAndKeepDensePositions() throws Exception {
        // given
        Person owner = person("kanban-card-parallel-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn column = columnOf(owner, list.id(), "A");
        UUID listId = list.id();
        UUID columnId = column.id();
        CardView first = cardOf(createCard(owner, "A1", listId, columnId));
        CardView second = cardOf(createCard(owner, "A2", listId, columnId));
        UUID firstId = first.id();
        UUID secondId = second.id();
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try (Connection connection = bean(DataSource.class).getConnection()) {
            connection.setAutoCommit(false);
            lockColumn(connection, columnId);
            int holderPid = holderPid(connection);
            Future<Integer> firstMove =
                    executor.submit(gated(ready, start, () -> moveStatus(owner, firstId, columnId, 2)));
            Future<Integer> secondMove =
                    executor.submit(gated(ready, start, () -> moveStatus(owner, secondId, columnId, 1)));

            // when
            assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            awaitLockWaiters(holderPid, COLUMN_LOCK_WAITERS);
            connection.commit();
            List<Integer> statuses = List.of(
                    firstMove.get(WAIT_SECONDS, TimeUnit.SECONDS), secondMove.get(WAIT_SECONDS, TimeUnit.SECONDS));

            // then
            assertThat(statuses).containsExactly(200, 200);
            assertThat(positionsIn(columnId)).containsExactly(1, 2);
            assertThat(cardIdsIn(columnId)).containsExactlyInAnyOrder(firstId, secondId);
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void aCardMoveWaitsForTheTaskListRowBeforeTheColumnRows() throws Exception {
        // given
        Person owner = person("kanban-card-list-lock-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn column = columnOf(owner, list.id(), "A");
        UUID listId = list.id();
        UUID columnId = column.id();
        CardView card = cardOf(createCard(owner, "A1", listId, null));
        UUID cardId = card.id();
        ExecutorService executor = Executors.newFixedThreadPool(1);
        try (Connection connection = bean(DataSource.class).getConnection()) {
            connection.setAutoCommit(false);
            lockTaskList(connection, listId);
            int holderPid = holderPid(connection);
            Future<Integer> move = executor.submit(() -> moveStatus(owner, cardId, columnId, 1));

            // when
            awaitLockWaiters(holderPid, 1);
            boolean finishedBeforeRelease = move.isDone();
            connection.commit();
            int status = move.get(WAIT_SECONDS, TimeUnit.SECONDS);

            // then
            assertThat(finishedBeforeRelease).isFalse();
            assertThat(status).isEqualTo(200);
            assertThat(positionsIn(columnId)).containsExactly(1);
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void twoCardsMovedInOppositeDirectionsBetweenTwoColumnsKeepDensePositions() throws Exception {
        // given
        Person owner = person("kanban-card-opposite-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn left = columnOf(owner, list.id(), "A");
        KanbanColumn right = columnOf(owner, list.id(), "B");
        UUID listId = list.id();
        UUID leftId = left.id();
        UUID rightId = right.id();
        CardView leftCard = cardOf(createCard(owner, "A1", listId, leftId));
        CardView rightCard = cardOf(createCard(owner, "B1", listId, rightId));
        UUID leftCardId = leftCard.id();
        UUID rightCardId = rightCard.id();
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Integer> leftToRight =
                    executor.submit(gated(ready, start, () -> moveStatus(owner, leftCardId, rightId, 1)));
            Future<Integer> rightToLeft =
                    executor.submit(gated(ready, start, () -> moveStatus(owner, rightCardId, leftId, 1)));

            // when
            assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            List<Integer> statuses = List.of(
                    leftToRight.get(WAIT_SECONDS, TimeUnit.SECONDS), rightToLeft.get(WAIT_SECONDS, TimeUnit.SECONDS));

            // then
            assertThat(statuses).containsExactly(200, 200);
            assertThat(cardIdsIn(leftId)).containsExactly(rightCardId);
            assertThat(cardIdsIn(rightId)).containsExactly(leftCardId);
            assertThat(positionsIn(leftId)).containsExactly(1);
            assertThat(positionsIn(rightId)).containsExactly(1);
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void aMoveLeavesOneInfoLineWithTheIdsAndNeverTheTitle(CapturedOutput output) throws Exception {
        // given
        Person owner = person("kanban-card-log-" + UUID.randomUUID());
        String title = "TajnyTytul-" + UUID.randomUUID();
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn column = columnOf(owner, list.id(), "A");
        UUID listId = list.id();
        UUID columnId = column.id();
        CardView task = cardOf(createCard(owner, title, listId, null));

        // when
        MvcResult moved = moveCard(owner, task.id(), columnId, 1);

        // then
        String taskId = task.id().toString();
        long lines = output.getOut()
                .lines()
                .filter(line -> line.contains("Moved kanban card of task " + taskId))
                .count();
        String line = output.getOut()
                .lines()
                .filter(entry -> entry.contains("Moved kanban card of task " + taskId))
                .findFirst()
                .orElse("");
        assertThat(statusOf(moved)).isEqualTo(200);
        assertThat(lines).isEqualTo(1L);
        assertThat(line).contains("INFO", columnId.toString(), "position 1");
        assertThat(output.getOut()).doesNotContain(title);
    }

    @Test
    void everyCardRejectionLeavesAnInfoLineWithItsIds(CapturedOutput output) throws Exception {
        // given
        Person owner = person("kanban-card-log-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        KanbanColumn column = columnOf(owner, list.id(), "A");
        UUID listId = list.id();
        UUID columnId = column.id();
        CardView task = cardOf(createCard(owner, "A1", listId, columnId));
        UUID missing = UUID.randomUUID();
        UUID missingColumn = UUID.randomUUID();

        // when
        MvcResult withoutTask = moveCard(owner, missing, columnId, 1);
        MvcResult withoutColumn = moveCard(owner, task.id(), missingColumn, 1);
        MvcResult invalidCreate = createCard(owner, "B", listId, missingColumn);

        // then
        long taskLines = output.getOut()
                .lines()
                .filter(line -> line.contains("Rejected a kanban card move: task " + missing))
                .count();
        long columnLines = output.getOut()
                .lines()
                .filter(line -> line.contains("Rejected a kanban card move: kanban column " + missingColumn))
                .count();
        long createLines = output.getOut()
                .lines()
                .filter(line -> line.contains("Rejected a task card: kanban column " + missingColumn))
                .count();
        assertThat(statusOf(withoutTask)).isEqualTo(404);
        assertThat(statusOf(withoutColumn)).isEqualTo(400);
        assertThat(statusOf(invalidCreate)).isEqualTo(400);
        assertThat(taskLines).isEqualTo(1L);
        assertThat(columnLines).isEqualTo(1L);
        assertThat(createLines).isEqualTo(1L);
    }

    private void assertRejected(MvcResult result) throws Exception {
        assertThat(statusOf(result)).isEqualTo(400);
        assertThat(errorCodeOf(result)).isEqualTo(TaskError.KANBAN_COLUMN_NOT_IN_LIST.getCode());
        assertThat(pointerOf(result)).isEqualTo("/kanbanColumnId");
    }

    private static void assertCard(CardView card, UUID columnId, int position) {
        assertThat(card.kanbanColumnId()).isEqualTo(columnId);
        assertThat(card.kanbanPosition()).isEqualTo(position);
    }

    private static void assertNoCard(CardView card) {
        assertThat(card.kanbanColumnId()).isNull();
        assertThat(card.kanbanPosition()).isNull();
    }

    private long storedTasks(Person owner) {
        UUID ownerId = owner.id().value();
        return jdbc().sql("select count(*) from task where person_id = ?")
                .param(ownerId)
                .query(Long.class)
                .single();
    }

    private void insertCompletedCard(UUID personId, UUID listId, UUID columnId, int position) {
        jdbc().sql("insert into task (id, person_id, title, priority, list_id, kanban_column_id,"
                        + " list_position, kanban_position, completed_at, created_at, updated_at)"
                        + " values (?, ?, 'Ukonczona', 'NONE', ?, ?, 1, ?, now(), now(), now())")
                .param(UUID.randomUUID())
                .param(personId)
                .param(listId)
                .param(columnId)
                .param(position)
                .update();
    }

    private void insertOpenCard(UUID personId, UUID listId, UUID columnId, int position) {
        jdbc().sql("insert into task (id, person_id, title, priority, list_id, kanban_column_id,"
                        + " list_position, kanban_position, created_at, updated_at)"
                        + " values (?, ?, 'Otwarta', 'NONE', ?, ?, 1, ?, now(), now())")
                .param(UUID.randomUUID())
                .param(personId)
                .param(listId)
                .param(columnId)
                .param(position)
                .update();
    }

    private List<UUID> cardIdsIn(UUID columnId) {
        return jdbc()
                .sql("select id from task where kanban_column_id = ? and kanban_position is not null"
                        + " order by kanban_position")
                .param(columnId)
                .query(UUID.class)
                .list()
                .stream()
                .map(Objects::requireNonNull)
                .toList();
    }

    private List<Integer> positionsIn(UUID columnId) {
        return jdbc()
                .sql("select kanban_position from task where kanban_column_id = ?"
                        + " and kanban_position is not null order by kanban_position")
                .param(columnId)
                .query(Integer.class)
                .list()
                .stream()
                .map(Objects::requireNonNull)
                .toList();
    }

    private JsonNode read(Person owner, UUID id) throws Exception {
        MockHttpServletRequestBuilder request = get(TASKS_PATH + "/" + id).with(login(owner));
        MvcResult result = perform(request);
        assertThat(statusOf(result)).isEqualTo(200);
        return bodyJson(result);
    }

    private MvcResult createCard(
            Person owner, String title, @Nullable UUID listId, @Nullable UUID columnId, Object... pairs)
            throws Exception {
        Map<String, Object> body = cardBody(title, listId, columnId, pairs);
        String json = MAPPER.writeValueAsString(body);
        MockHttpServletRequestBuilder request = post(TASKS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json);
        return perform(request);
    }

    private MvcResult updateCard(
            Person owner, UUID id, String title, @Nullable UUID listId, @Nullable UUID columnId, Object... pairs)
            throws Exception {
        Map<String, Object> body = cardBody(title, listId, columnId, pairs);
        String json = MAPPER.writeValueAsString(body);
        MockHttpServletRequestBuilder request = put(TASKS_PATH + "/" + id)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json);
        return perform(request);
    }

    private static Map<String, Object> cardBody(
            String title, @Nullable UUID listId, @Nullable UUID columnId, Object... pairs) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("title", title);
        body.put("listId", listId);
        body.put("kanbanColumnId", columnId);
        for (int index = 0; index < pairs.length; index += 2) {
            body.put((String) pairs[index], pairs[index + 1]);
        }
        return body;
    }

    private MvcResult moveCard(Person owner, UUID taskId, @Nullable UUID columnId, int targetPosition)
            throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("kanbanColumnId", columnId);
        body.put("targetPosition", targetPosition);
        String json = MAPPER.writeValueAsString(body);
        String path = CARD_PATH.replace("{id}", taskId.toString());
        MockHttpServletRequestBuilder request = put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json);
        return perform(request);
    }

    private int moveStatus(Person owner, UUID taskId, UUID columnId, int targetPosition) throws Exception {
        MvcResult result = moveCard(owner, taskId, columnId, targetPosition);
        return statusOf(result);
    }

    private MvcResult state(Person owner, UUID id, String action) throws Exception {
        MockHttpServletRequestBuilder request =
                post(TASKS_PATH + "/" + id + "/" + action).with(login(owner)).with(csrf());
        return perform(request);
    }

    private MvcResult deleteColumn(Person owner, UUID listId, UUID columnId) throws Exception {
        String path = COLUMN_PATH.replace("{listId}", listId.toString()).replace("{columnId}", columnId.toString());
        MockHttpServletRequestBuilder request = delete(path).with(login(owner)).with(csrf());
        return perform(request);
    }

    private static JsonNode bodyJson(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    private static CardView cardOf(MvcResult result) throws Exception {
        JsonNode body = bodyJson(result);
        return cardOf(body);
    }

    private static CardView cardOf(JsonNode task) {
        JsonNode id = task.path("id");
        JsonNode list = task.path("listId");
        JsonNode column = task.path("kanbanColumnId");
        JsonNode position = task.path("kanbanPosition");
        JsonNode completedAt = task.path("completedAt");
        UUID taskId = UUID.fromString(id.asString());
        UUID listId = uuidOrNull(list);
        UUID columnId = uuidOrNull(column);
        Integer positionValue = position.isNull() ? null : position.asInt();
        boolean completed = !completedAt.isNull();
        return new CardView(taskId, listId, columnId, positionValue, completed);
    }

    private static @Nullable UUID uuidOrNull(JsonNode node) {
        return node.isNull() ? null : UUID.fromString(node.asString());
    }

    private static String errorCodeOf(MvcResult result) throws Exception {
        JsonNode body = bodyJson(result);
        return body.path("code").asString();
    }

    private static String pointerOf(MvcResult result) throws Exception {
        JsonNode body = bodyJson(result);
        return body.path("errors").path(0).path("pointer").asString();
    }

    private TaskList taskListOf(Person owner, String name) {
        return bean(TaskListService.class).create(owner.id(), new TaskListDraft(name));
    }

    private KanbanColumn columnOf(Person owner, UUID listId, String name) {
        return bean(KanbanColumnService.class).create(owner.id(), listId, new KanbanColumnDraft(name));
    }

    private static <T> Callable<T> gated(CountDownLatch ready, CountDownLatch start, Callable<T> action) {
        return () -> {
            ready.countDown();
            start.await();
            return action.call();
        };
    }

    private void awaitLockWaiters(int holderPid, int expected) {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(LOCK_WAIT_SECONDS);
        int waiting = 0;
        while (waiting < expected && System.nanoTime() < deadline) {
            waiting = lockWaiters(holderPid);
            if (waiting < expected) {
                LockSupport.parkNanos(TimeUnit.MILLISECONDS.toNanos(LOCK_POLL_MILLIS));
            }
        }
        assertThat(waiting).as("requests blocked behind the locked row").isEqualTo(expected);
    }

    private int lockWaiters(int holderPid) {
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

    private static void lockColumn(Connection connection, UUID columnId) throws Exception {
        try (PreparedStatement lock =
                connection.prepareStatement("select id from kanban_column where id = ? for update")) {
            lock.setObject(1, columnId);
            try (ResultSet rows = lock.executeQuery()) {
                assertThat(rows.next()).isTrue();
            }
        }
    }

    private static void lockTaskList(Connection connection, UUID listId) throws Exception {
        try (PreparedStatement lock = connection.prepareStatement("select id from task_list where id = ? for update")) {
            lock.setObject(1, listId);
            try (ResultSet rows = lock.executeQuery()) {
                assertThat(rows.next()).isTrue();
            }
        }
    }

    /** The card fields of one task response; the test reads behaviour through the API, not the entity. */
    private record CardView(
            UUID id,
            @Nullable UUID listId,
            @Nullable UUID kanbanColumnId,
            @Nullable Integer kanbanPosition,
            boolean completed) {}
}
