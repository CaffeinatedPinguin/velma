package dev.velma.identity.profile;

import java.time.ZoneId;

/** The one place that decides whether a name is a supported IANA time zone. */
public final class TimeZoneNames {

    private TimeZoneNames() {}

    /** Whether {@code zone} is a named IANA zone; offsets, blanks, paths and unknown names are not. */
    public static boolean isValid(String zone) {
        return ZoneId.getAvailableZoneIds().contains(zone);
    }
}
