package dev.velma.payments;

import java.util.UUID;

/** A link to the previous or the next service of a renewal chain. */
public record ServiceLink(UUID id, String title) {}
