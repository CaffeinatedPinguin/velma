package dev.velma.tokens.web;

import dev.velma.identity.PersonId;
import dev.velma.tokens.ApiToken;
import dev.velma.tokens.ApiTokenService;
import dev.velma.tokens.ApiTokenSubmission;
import dev.velma.tokens.CreatedApiToken;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The session-only HTTP adapter for managing the caller's API tokens. */
@Tag(name = "tokens")
@RestController
@RequiredArgsConstructor
final class ApiTokensController {

    private final ApiTokenService tokens;

    @ListApiTokensOperation
    @GetMapping(path = TokenPaths.TOKENS, produces = TokenPaths.JSON)
    List<ApiTokenResponse> listTokens(CurrentUser user) {
        List<ApiToken> tokensOfPerson = tokens.list(new PersonId(user.personId()));
        return tokensOfPerson.stream().map(ApiTokenResponse::from).toList();
    }

    @CreateApiTokenOperation
    @PostMapping(path = TokenPaths.TOKENS, consumes = TokenPaths.JSON, produces = TokenPaths.JSON)
    ResponseEntity<CreatedApiTokenResponse> createToken(
            @Valid @RequestBody ApiTokenRequest request, CurrentUser user, HttpServletRequest httpRequest) {
        String address = httpRequest.getRemoteAddr();
        ApiTokenSubmission submission =
                new ApiTokenSubmission(request.name(), request.scope(), request.expiresAt(), address);

        CreatedApiToken created = tokens.create(new PersonId(user.personId()), submission, httpRequest);
        UUID id = created.apiToken().id();

        return ResponseEntity.created(TokenPaths.locationOf(id)).body(CreatedApiTokenResponse.from(created));
    }

    @RevokeApiTokenOperation
    @DeleteMapping(path = TokenPaths.TOKEN)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void revokeToken(@PathVariable UUID id, CurrentUser user, HttpServletRequest httpRequest) {
        tokens.revoke(new PersonId(user.personId()), id, httpRequest.getRemoteAddr());
    }
}
