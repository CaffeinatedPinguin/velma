package dev.velma.tasks;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.tasks.internal.TaskSearchStore;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The public task search service: matching tasks and task lists of one person. */
@Slf4j
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class TaskSearchService {

    private final TaskSearchStore searchStore;

    private final ProfileService profiles;

    /** The tasks and task lists of the person matching the text and tag filters in one bounded search. */
    public TaskSearchResult search(PersonId person, TaskSearch search) {
        ZoneId zone = profiles.effectiveZone(person);
        TaskSearchResult result = searchStore.search(person, search, zone);
        List<TaskSearchHit> tasks = result.tasks();
        List<TaskList> lists = result.taskLists();
        log.debug("Task search of person {} found {} tasks and {} lists.", person.value(), tasks.size(), lists.size());

        return result;
    }

    /** The same task and list search for a caller that carries only the person id. */
    public TaskSearchResult search(UUID person, TaskSearch search) {
        return search(new PersonId(person), search);
    }
}
