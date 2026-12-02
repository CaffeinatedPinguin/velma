package dev.velma.identity.web;

import dev.velma.web.ApiPaths;

/** The fixed HTTP paths of the caller's profile settings (ADR 0004). */
public final class ProfilePaths {

    public static final String TIME_ZONE = ApiPaths.PREFIX + "/profile/timezone";

    public static final String LANGUAGE = ApiPaths.PREFIX + "/profile/language";

    private ProfilePaths() {}
}
