package dev.velma.tasks;

import java.util.UUID;

/**
 * One kanban column of a task list. The position is dense within the list; a column always belongs
 * to a real task list, never to the virtual Inbox.
 */
public record KanbanColumn(UUID id, String name, int position) {}
