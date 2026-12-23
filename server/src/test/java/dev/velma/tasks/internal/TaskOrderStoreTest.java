package dev.velma.tasks.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskDraft;
import dev.velma.tasks.TaskPriority;
import dev.velma.tasks.TaskSchedule;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** A task that leaves the open range between the two reads of a reorder is refused instead of crashing. */
class TaskOrderStoreTest {

    @Test
    void refusesATaskThatClosedBetweenTheReads() {
        // given
        TaskRepository tasks = mock(TaskRepository.class);
        TaskOrderStore store = new TaskOrderStore(tasks);
        UUID personId = UUID.randomUUID();
        PersonId owner = new PersonId(personId);
        TaskEntity moving = task(owner);
        UUID movingId = moving.getId();
        Optional<TaskEntity> found = Optional.of(moving);
        List<TaskEntity> open = List.of(task(owner));
        when(tasks.findByIdAndPersonId(movingId, personId)).thenReturn(found);
        when(tasks.findOpenInboxOrdered(personId)).thenReturn(open);

        // when
        TaskOrderStore.OrderMove move = store.move(owner, movingId, 1);

        // then
        assertThat(move.outcome()).isEqualTo(TaskOrderStore.OrderOutcome.NOT_REORDERABLE);
        assertThat(move.ordered()).isEmpty();
    }

    private static TaskEntity task(PersonId owner) {
        TaskDraft draft = new TaskDraft(
                "Zadanie", null, TaskPriority.NONE, null, List.of(), null, null, null, null, null, null, null);

        TaskSchedule schedule = TaskSchedule.create(draft.scheduleFields(), ZoneId.of("UTC"));
        return new TaskEntity(owner, draft, schedule, 1);
    }
}
