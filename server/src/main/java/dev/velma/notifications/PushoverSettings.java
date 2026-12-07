package dev.velma.notifications;

/** Whether Pushover is set up for the person and whether the server may store keys at all. */
public record PushoverSettings(boolean configured, boolean available) {}
