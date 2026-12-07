package dev.velma.tasks;

import java.util.UUID;

/**
 * One entry of the manual order of a list: the task id and its 1-based position among the open,
 * unarchived tasks of the list (the Inbox included). The position is stored only on the task and is
 * never part of the task response.
 */
public record TaskPosition(UUID id, int position) {}
