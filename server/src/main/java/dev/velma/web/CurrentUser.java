package dev.velma.web;

import java.util.UUID;

/** The authenticated caller: the person the session or token belongs to. */
public record CurrentUser(UUID personId) {}
