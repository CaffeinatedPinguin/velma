package dev.velma.notifications.web;

import dev.velma.web.ApiPaths;

/** The fixed HTTP paths of the caller's notification settings (ADR 0004, ADR 0013). */
public final class NotificationSettingsPaths {

    public static final String SETTINGS = ApiPaths.PREFIX + "/notification-settings";

    public static final String PUSHOVER = SETTINGS + "/pushover";

    public static final String PUSHOVER_TEST = PUSHOVER + "/test";

    private NotificationSettingsPaths() {}
}
