package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.tasks.Task;
import dev.velma.web.PageQuery;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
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

    private final Clock clock;

    @Transactional(readOnly = true)
    public Page<Task> page(PersonId owner, TaskListing listing, PageQuery query) {
        var pageable = TaskPageRequest.of(query);
        Instant now = clock.instant();
        var specification = TaskSpecifications.matching(owner.value(), listing, now);
        Page<TaskEntity> page = tasks.findAll(specification, pageable);
        var tagIds = TaskTags.forPage(assignments, owner, page.getContent());
        return page.map(entity -> toTask(entity, tagIds, now));
    }

    private static Task toTask(TaskEntity entity, TaskTags.TagIds tagIds, Instant now) {
        List<UUID> ids = tagIds.of(entity.getId());
        return TaskMapper.toTask(entity, ids, now);
    }
}
