package dev.velma.tasks;

import java.util.List;

/** The bounded result of one task search: matching tasks and matching task lists. */
public record TaskSearchResult(List<TaskSearchHit> tasks, List<TaskList> taskLists) {

    public TaskSearchResult {
        tasks = List.copyOf(tasks);
        taskLists = List.copyOf(taskLists);
    }
}
