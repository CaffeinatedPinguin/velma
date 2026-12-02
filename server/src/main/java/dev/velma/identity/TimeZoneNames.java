package dev.velma.identity;

import dev.velma.web.ApiException;
import java.time.ZoneId;
import java.util.regex.Pattern;

/** The one place that decides whether a name is a supported IANA time zone. */
public final class TimeZoneNames {

    /** Offset forms such as {@code +02:00}, {@code UTC+2} and {@code GMT+1}; never a named zone. */
    private static final Pattern OFFSET_ID =
            Pattern.compile("^(?:[+-]\\d{2}:?\\d{2}|(?:UTC|GMT|UT)[+-]\\d{1,2}(?::\\d{2})?)$");

    private TimeZoneNames() {}

    /** Whether {@code zone} is a named IANA zone, never an offset such as {@code +02:00}. */
    public static boolean isValid(String zone) {
        boolean blank = zone.isBlank();
        boolean tooLong = IdentityLimits.isTooLong(zone, IdentityLimits.TIME_ZONE_MAX_LENGTH);
        boolean offset = OFFSET_ID.matcher(zone).matches();
        boolean named = ZoneId.getAvailableZoneIds().contains(zone);
        return !blank && !tooLong && !offset && named;
    }

    /** Returns the parsed zone or fails the request with the shared invalid-zone code. */
    static ZoneId requireValid(String zone) {
        if (!isValid(zone)) {
            throw new ApiException(IdentityError.INVALID_TIME_ZONE);
        }
        return ZoneId.of(zone);
    }
}
