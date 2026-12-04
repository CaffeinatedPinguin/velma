package dev.velma.security.web;

import dev.velma.security.local.LocalLogin;
import dev.velma.security.local.LocalLoginSession;
import dev.velma.web.ApiPaths;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the login options and the local login (ADR 0005). */
@Tag(name = "auth")
@RestController
@RequiredArgsConstructor
final class LocalLoginController {

    private static final String ERROR_MEDIA_TYPE = MediaType.APPLICATION_PROBLEM_JSON_VALUE;

    private final LocalLogin localLogin;

    private final LocalLoginSession localLoginSession;

    private final ObjectProvider<ClientRegistrationRepository> registrations;

    @GetLoginOptionsOperation
    @GetMapping(path = ApiPaths.AUTH_OPTIONS, produces = MediaType.APPLICATION_JSON_VALUE)
    LoginOptionsResponse getLoginOptions() {
        return new LoginOptionsResponse(registrations.getIfAvailable() != null, localLogin.enabled());
    }

    @LogInLocallyOperation
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "The local account was signed in."),
        @ApiResponse(
                responseCode = "401",
                description = "The username or password is invalid.",
                content = @Content(mediaType = ERROR_MEDIA_TYPE)),
        @ApiResponse(responseCode = "404", description = "Local accounts are not configured.")
    })
    @PostMapping(path = ApiPaths.AUTH_LOGIN, consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logInLocally(
            @RequestBody LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        Authentication authentication =
                localLogin.authenticate(request.username(), request.password(), httpRequest.getRemoteAddr());
        localLoginSession.establish(authentication, httpRequest, httpResponse);
    }

    record LoginOptionsResponse(
            @Schema(description = "Whether an OIDC provider is configured", requiredMode = Schema.RequiredMode.REQUIRED)
            boolean oidc,

            @Schema(
                    description = "Whether at least one local account is configured",
                    requiredMode = Schema.RequiredMode.REQUIRED)
            boolean local) {}

    record LoginRequest(String username, String password) {}
}
