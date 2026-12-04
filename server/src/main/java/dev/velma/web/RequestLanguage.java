package dev.velma.web;

import org.jspecify.annotations.Nullable;

/** The {@code Accept-Language} header of a request, or null when there is none. */
public record RequestLanguage(@Nullable String header) {}
