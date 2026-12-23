package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.tasks.Task;
import dev.velma.tasks.TaskList;
import dev.velma.tasks.TaskReminder;
import dev.velma.tasks.TaskSearch;
import dev.velma.tasks.TaskSearchHit;
import dev.velma.tasks.TaskSearchResult;
import dev.velma.web.LikePattern;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Searches tasks and task lists of one person, loading tags and reminders of a found page in batches. */
@Component
@RequiredArgsConstructor
public class TaskSearchStore {

    private final TaskRepository tasks;

    private final TaskListRepository lists;

    private final TaskTagRepository assignments;

    private final TaskReminderStore reminders;

    private final Clock clock;

    /** The tasks and task lists of the person matching the search in one bounded result. */
    @Transactional(readOnly = true)
    public TaskSearchResult search(PersonId owner, TaskSearch search, ZoneId zone) {
        if (search.limit() < 1) {
            return new TaskSearchResult(List.of(), List.of());
        }

        List<TaskSearchHit> foundTasks = searchTasks(owner, search).stream()
                .map(task -> new TaskSearchHit(task, task.dueDay(zone)))
                .toList();

        List<TaskList> foundLists = searchLists(owner, search.text(), search.limit());
        return new TaskSearchResult(foundTasks, foundLists);
    }

    private List<Task> searchTasks(PersonId owner, TaskSearch search) {
        if (search.unmatchedTag() || (search.text().isEmpty() && search.tagIds().isEmpty()) || search.limit() < 1) {
            return List.of();
        }

        String pattern = LikePattern.contains(search.text());
        int tagCount = search.tagIds().size();
        TaskSearchScope scope = new TaskSearchScope(search.listId(), search.tagIds(), tagCount);
        Pageable pageable = PageRequest.of(0, search.limit());
        List<TaskEntity> found = tagCount == 0
                ? tasks.searchText(owner.value(), pattern, scope, pageable)
                : tasks.searchTagged(owner.value(), pattern, scope, pageable);

        return toTasks(owner, found);
    }

    private List<TaskList> searchLists(PersonId owner, String text, int limit) {
        String stripped = text.strip();
        if (stripped.isEmpty() || limit < 1) {
            return List.of();
        }

        String pattern = LikePattern.contains(stripped);
        Pageable pageable = PageRequest.of(0, limit);

        return lists.search(owner.value(), pattern, pageable).stream()
                .map(TaskListMapper::toTaskList)
                .toList();
    }

    private List<Task> toTasks(PersonId owner, List<TaskEntity> found) {
        TaskTags.TagIds tagIds = TaskTags.forPage(assignments, owner, found);
        List<UUID> taskIds = found.stream().map(TaskEntity::getId).toList();
        Map<UUID, List<TaskReminder>> remindersByTask = taskIds.isEmpty() ? Map.of() : reminders.byTaskIds(taskIds);
        Instant now = clock.instant();

        return found.stream()
                .map(entity -> toTask(entity, tagIds, remindersByTask, now))
                .toList();
    }

    private static Task toTask(
            TaskEntity entity, TaskTags.TagIds tagIds, Map<UUID, List<TaskReminder>> remindersByTask, Instant now) {
        List<UUID> ids = tagIds.of(entity.getId());
        List<TaskReminder> taskReminders = remindersByTask.getOrDefault(entity.getId(), List.of());
        List<TaskReminder> sortedReminders = taskReminders.stream()
                .sorted(Comparator.comparingInt(TaskReminder::minutesBefore))
                .toList();

        return TaskMapper.toTask(entity, ids, sortedReminders, now);
    }
}
