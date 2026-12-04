package dev.velma.tasks.web;

import dev.velma.web.ApiPaths;
import java.net.URI;
import java.util.UUID;
import org.springframework.http.MediaType;

/** The paths, the JSON media type and the created-list location of the task-list catalog. */
final class TaskListPaths {

    static final String TASK_LISTS = ApiPaths.PREFIX + "/task-lists";

    static final String TASK_LIST = TASK_LISTS + "/{id}";

    static final String POSITION = TASK_LIST + "/position";

    static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    private TaskListPaths() {}

    static URI locationOf(UUID id) {
        return URI.create(TASK_LISTS + "/" + id);
    }
}
