package dev.velma.identity.web;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.Language;
import dev.velma.identity.profile.ProfileService;
import dev.velma.web.CurrentUser;
import dev.velma.web.RequestLanguage;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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

    private final ProfileService profiles;

    @GetLanguageOperation
    @GetMapping(path = ProfilePaths.LANGUAGE, produces = MediaType.APPLICATION_JSON_VALUE)
    LanguageResponse getLanguage(CurrentUser user) {
        PersonId personId = personIdOf(user);
        Language requested = Language.fromAcceptLanguage(RequestLanguage.header());
        return LanguageResponse.from(profiles.getLanguage(personId, requested));
    }

    @SetLanguageOperation
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "The stored and effective language."),
        @ApiResponse(responseCode = "400", description = "The language is invalid.")
    })
    @PutMapping(
            path = ProfilePaths.LANGUAGE,
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    LanguageResponse setLanguage(@Valid @RequestBody LanguageRequest request, CurrentUser user) {
        PersonId personId = personIdOf(user);
        var setting = profiles.setLanguage(personId, request.language());
        return LanguageResponse.from(setting);
    }

    @ResetLanguageOperation
    @DeleteMapping(path = ProfilePaths.LANGUAGE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resetLanguage(CurrentUser user) {
        profiles.resetLanguage(personIdOf(user));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
