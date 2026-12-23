package dev.velma.web;

import org.jspecify.annotations.Nullable;

/**
 * The single rule for a URL that stays inside this application (ADR 0005): it starts with '/', the
 * second character is neither '/' nor '\' (browsers read both as the start of a host) and it holds
 * no control character (browsers drop tabs and line breaks before parsing).
 *
 * <p>The conditions are those of {@code Url.IsLocalUrl} in ASP.NET Core; neither the JDK nor Spring
 * offers such a check:
 * https://github.com/dotnet/aspnetcore/blob/main/src/Shared/ResultsHelpers/SharedUrlHelper.cs
 */
public final class ApplicationRelativeUrl {

    private static final char SLASH = '/';

    private static final char BACKSLASH = '\\';

    private ApplicationRelativeUrl() {}

    /** Whether the value is a safe path of this origin. */
    public static boolean isSafe(@Nullable String value) {
        if (value == null || value.isEmpty() || value.charAt(0) != SLASH) {
            return false;
        }

        return !startsAHost(value) && value.chars().noneMatch(Character::isISOControl);
    }

    private static boolean startsAHost(String value) {
        return value.length() > 1 && (value.charAt(1) == SLASH || value.charAt(1) == BACKSLASH);
    }
}
