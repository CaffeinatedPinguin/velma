package dev.velma.tasks;

/**
 * The input of a kanban-column create or rename. The constructor is the single place a name becomes
 * its stored form; the service checks the length of that normalized value.
 */
public record KanbanColumnDraft(String name) {

    public KanbanColumnDraft {
        name = CatalogNames.normalize(name);
    }
}
