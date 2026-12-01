package dev.velma.security.web;

import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.security.LocalPersonUser;
import dev.velma.security.LoginMethod;
import dev.velma.web.ApiException;
import dev.velma.web.ApiPaths;
import dev.velma.web.CommonError;
import dev.velma.web.CurrentUser;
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

    @GetMeOperation
    @GetMapping(path = ME_PATH, produces = MediaType.APPLICATION_JSON_VALUE)
    MeResponse me(CurrentUser user, Authentication authentication) {
        Person person = persons.find(new PersonId(user.personId())).orElseThrow(MeController::unauthenticated);
        UUID personId = person.id().value();
        return new MeResponse(personId, person.displayName(), loginMethodOf(authentication));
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
            LoginMethod loginMethod) {}
}
