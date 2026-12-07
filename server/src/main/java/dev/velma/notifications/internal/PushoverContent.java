package dev.velma.notifications.internal;

import org.jspecify.annotations.Nullable;

/** The localized title, message and optional link of one Pushover message. */
record PushoverContent(
        String title, String message, @Nullable String url) {}
