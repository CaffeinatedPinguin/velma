package dev.velma.tasks;

/**
 * The input of a task-list create or rename. The constructor is the single place a name becomes its
 * stored form; the service checks the length of that normalized value.
 */
public record TaskListDraft(String name) {

    public TaskListDraft {
        name = TaskListNames.normalize(name);
    }
}
