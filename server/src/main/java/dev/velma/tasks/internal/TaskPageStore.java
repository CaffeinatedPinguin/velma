package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.tasks.Task;
import dev.velma.tasks.TaskFilter;
import dev.velma.tasks.TaskReminder;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence step of one page of tasks, with the tags of the whole page loaded in one query. */
@Component
@RequiredArgsConstructor
public class TaskPageStore {

    private final TaskRepository tasks;

    private final TaskTagRepository assignments;

    private final TaskReminderStore reminders;

    private final Clock clock;

    /** One page of the person's tasks under the validated filters; a plain read logs nothing. */
    @Transactional(readOnly = true)
    public PageResponse<Task> list(PersonId owner, TaskFilter filter, ZoneId zone, PageQuery query) {
        TaskListing listing = TaskListing.of(owner, filter, zone);
        Page<Task> page = page(owner, listing, query);

        return new PageResponse<>(
                page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    @Transactional(readOnly = true)
    public Page<Task> page(PersonId owner, TaskListing listing, PageQuery query) {
        var pageable = TaskPageRequest.of(query);
        Instant now = clock.instant();
        var specification = TaskSpecifications.matching(owner.value(), listing, now);
        Page<TaskEntity> page = tasks.findAll(specification, pageable);
        var tagIds = TaskTags.forPage(assignments, owner, page.getContent());
        List<UUID> taskIds = page.getContent().stream().map(TaskEntity::getId).toList();
        Map<UUID, List<TaskReminder>> remindersByTask = reminders.byTaskIds(taskIds);

        return page.map(entity -> toTask(entity, tagIds, remindersByTask, now));
    }

    private static Task toTask(
            TaskEntity entity, TaskTags.TagIds tagIds, Map<UUID, List<TaskReminder>> remindersByTask, Instant now) {
        List<UUID> ids = tagIds.of(entity.getId());
        List<TaskReminder> taskReminders = remindersByTask.getOrDefault(entity.getId(), List.of()).stream()
                .sorted(Comparator.comparingInt(TaskReminder::minutesBefore))
                .toList();

        return TaskMapper.toTask(entity, ids, taskReminders, now);
    }
}
