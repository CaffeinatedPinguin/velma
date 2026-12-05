package dev.velma.tasks;

import java.util.UUID;

/**
 * One task list of a person. The position is dense within the person's catalog, archived lists
 * included; the Inbox is virtual and never appears here.
 */
public record TaskList(UUID id, String name, boolean archived, int position) {}
