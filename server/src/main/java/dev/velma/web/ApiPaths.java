package dev.velma.web;

/** The single place the public API version, prefixes and security endpoints live. */
public final class ApiPaths {

    public static final String VERSION = "v1";

    public static final String PREFIX = "/api/" + VERSION;

    public static final String API_V1_ALL = PREFIX + "/**";

    public static final String OAUTH2 = "/oauth2";

    public static final String OAUTH2_ALL = OAUTH2 + "/**";

    public static final String LOGIN = "/login";

    public static final String LOGIN_ALL = LOGIN + "/oauth2/**";

    public static final String OIDC_LOGIN_PAGE = OAUTH2 + "/authorization/oidc";

    public static final String LOGOUT = "/logout";

    public static final String AUTH_OPTIONS = PREFIX + "/auth/options";

    public static final String AUTH_LOGIN = PREFIX + "/auth/login";

    public static final String ME = PREFIX + "/me";

    public static final String CHANGE_PASSWORD = ME + "/change-password";

    public static final String ADMIN_USERS = PREFIX + "/admin/users";

    public static final String ADMIN_ALL = PREFIX + "/admin/**";

    public static final String HEALTHZ = "/healthz";

    private ApiPaths() {}
}
