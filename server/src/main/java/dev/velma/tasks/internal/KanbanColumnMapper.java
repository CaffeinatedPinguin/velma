package dev.velma.tasks.internal;

import dev.velma.tasks.KanbanColumn;

/** Maps the kanban-column entity to the public record; the entity never leaves {@code internal}. */
final class KanbanColumnMapper {

    private KanbanColumnMapper() {}

    static KanbanColumn toKanbanColumn(KanbanColumnEntity entity) {
        return new KanbanColumn(entity.getId(), entity.getName(), entity.getPosition());
    }
}
