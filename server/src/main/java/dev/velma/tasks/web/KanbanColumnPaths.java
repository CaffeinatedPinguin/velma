package dev.velma.tasks.web;

import java.net.URI;
import java.util.UUID;
import org.springframework.http.MediaType;

/** The paths, the JSON media type and the created-column location of the kanban-column API. */
final class KanbanColumnPaths {

    static final String KANBAN_COLUMNS = TaskListPaths.TASK_LISTS + "/{listId}/kanban-columns";

    static final String KANBAN_COLUMN = KANBAN_COLUMNS + "/{columnId}";

    static final String POSITION = KANBAN_COLUMN + "/position";

    static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    private KanbanColumnPaths() {}

    static URI locationOf(UUID listId, UUID columnId) {
        return URI.create(TaskListPaths.TASK_LISTS + "/" + listId + "/kanban-columns/" + columnId);
    }
}
