package dev.velma.tasks.web;

import dev.velma.web.ApiPaths;
import java.net.URI;
import java.util.UUID;
import org.springframework.http.MediaType;

/** The paths, the JSON media type and the created-task location of the task resource. */
final class TaskPaths {

    static final String TASKS = ApiPaths.PREFIX + "/tasks";

    static final String TASK = TASKS + "/{id}";

    static final String OCCURRENCES = TASKS + "/occurrences";

    static final String OCCURRENCE_STATUS = TASK + "/occurrences/{date}/status";

    static final String TASK_COMPLETE = TASK + "/complete";

    static final String TASK_REOPEN = TASK + "/reopen";

    static final String TASK_ARCHIVE = TASK + "/archive";

    static final String TASK_RESTORE = TASK + "/restore";

    static final String TASK_KANBAN_CARD = TASK + "/kanban-card";

    static final String TASK_POSITION = TASK + "/position";

    static final String DAY_ORDER = TASKS + "/day-order";

    static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    private TaskPaths() {}

    static URI locationOf(UUID id) {
        return URI.create(TASKS + "/" + id);
    }
}
