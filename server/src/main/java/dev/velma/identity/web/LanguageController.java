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

/** The HTTP adapter of the caller's language; it always uses the authenticated person (ADR 0005). */
@Tag(name = "profile")
@RestController
@RequiredArgsConstructor
final class LanguageController {

    private static final String LANGUAGE_PATH = ApiPaths.PREFIX + "/profile/language";

    private final ProfileService profiles;

    @GetLanguageOperation
    @GetMapping(path = LANGUAGE_PATH, produces = MediaType.APPLICATION_JSON_VALUE)
    LanguageResponse getLanguage(CurrentUser user) {
        PersonId personId = personIdOf(user);
        return LanguageResponse.from(profiles.getLanguage(personId));
    }

    @SetLanguageOperation
    @ApiResponse(
            responseCode = "400",
            description = "The language is invalid.",
            content =
                    @Content(
                            mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
                            schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping(
            path = LANGUAGE_PATH,
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    LanguageResponse setLanguage(@Valid @RequestBody LanguageRequest request, CurrentUser user) {
        String language = Objects.requireNonNull(request.language());
        PersonId personId = personIdOf(user);
        return LanguageResponse.from(profiles.setLanguage(personId, language));
    }

    @ResetLanguageOperation
    @DeleteMapping(path = LANGUAGE_PATH)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resetLanguage(CurrentUser user) {
        profiles.resetLanguage(personIdOf(user));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
