package dev.velma.security.web;

import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.identity.profile.Language;
import dev.velma.identity.profile.ProfileService;
import dev.velma.security.local.LocalPersonUser;
import dev.velma.security.login.LoginMethod;
import dev.velma.web.ApiException;
import dev.velma.web.ApiPaths;
import dev.velma.web.CommonError;
import dev.velma.web.CurrentUser;
import dev.velma.web.RequestLanguage;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "me")
@RestController
@RequiredArgsConstructor
final class MeController {

    private static final String ME_PATH = ApiPaths.PREFIX + "/me";

    private final PersonService persons;

    private final ProfileService profiles;

    @GetMeOperation
    @GetMapping(path = ME_PATH, produces = MediaType.APPLICATION_JSON_VALUE)
    MeResponse me(CurrentUser user, Authentication authentication) {
        Person person = persons.find(new PersonId(user.personId())).orElseThrow(MeController::unauthenticated);
        UUID personId = person.id().value();
        String timeZone = profiles.effectiveZone(person.id()).getId();
        Language requested = Language.fromAcceptLanguage(RequestLanguage.header());
        Language language = profiles.effectiveLanguage(person.id(), requested);
        return new MeResponse(personId, person.displayName(), loginMethodOf(authentication), timeZone, language);
    }

    private static LoginMethod loginMethodOf(Authentication authentication) {
        if (authentication.getPrincipal() instanceof LocalPersonUser) {
            return LoginMethod.LOCAL;
        }
        return LoginMethod.OIDC;
    }

    private static ApiException unauthenticated() {
        return new ApiException(CommonError.UNAUTHENTICATED);
    }

    record MeResponse(
            @Schema(description = "The person identifier", requiredMode = Schema.RequiredMode.REQUIRED)
            UUID id,

            @Schema(
                    description = "The display name stored at the first login",
                    requiredMode = Schema.RequiredMode.REQUIRED)
            String displayName,

            @Schema(description = "How the person signed in", requiredMode = Schema.RequiredMode.REQUIRED)
            LoginMethod loginMethod,

            @Schema(description = "The effective time zone of the person", requiredMode = Schema.RequiredMode.REQUIRED)
            String timeZone,

            @Schema(description = "The effective language of the person", requiredMode = Schema.RequiredMode.REQUIRED)
            Language language) {}
}
