package dev.velma.identity.web;

import dev.velma.identity.PersonId;
import dev.velma.identity.ProfileService;
import dev.velma.web.ApiPaths;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the caller's time zone; it always uses the authenticated person (ADR 0005). */
@Tag(name = "profile")
@RestController
@RequiredArgsConstructor
final class TimeZoneController {

    private static final String TIME_ZONE_PATH = ApiPaths.PREFIX + "/profile/timezone";

    private final ProfileService profiles;

    @GetTimeZoneOperation
    @GetMapping(path = TIME_ZONE_PATH, produces = MediaType.APPLICATION_JSON_VALUE)
    TimeZoneResponse getTimeZone(CurrentUser user) {
        PersonId personId = personIdOf(user);
        return TimeZoneResponse.from(profiles.getTimeZone(personId));
    }

    @SetTimeZoneOperation
    @ApiResponse(
            responseCode = "400",
            description = "The time zone is invalid.",
            content =
                    @Content(
                            mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
                            schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping(
            path = TIME_ZONE_PATH,
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    TimeZoneResponse setTimeZone(@Valid @RequestBody TimeZoneRequest request, CurrentUser user) {
        String zone = Objects.requireNonNull(request.zone());
        PersonId personId = personIdOf(user);
        return TimeZoneResponse.from(profiles.setTimeZone(personId, zone));
    }

    @ResetTimeZoneOperation
    @DeleteMapping(path = TIME_ZONE_PATH)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resetTimeZone(CurrentUser user) {
        profiles.resetTimeZone(personIdOf(user));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
