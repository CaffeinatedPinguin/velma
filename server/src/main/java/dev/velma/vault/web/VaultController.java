package dev.velma.vault.web;

import dev.velma.identity.PersonId;
import dev.velma.vault.VaultService;
import dev.velma.web.ApiPaths;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the private session of the authenticated person. */
@Tag(name = "vault")
@RestController
@RequiredArgsConstructor
final class VaultController {

    private static final String VAULT = ApiPaths.PREFIX + "/vault";

    private static final String EVENTS = VAULT + "/events";

    private static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    private final VaultService vault;

    @GetVaultOperation
    @GetMapping(path = VAULT, produces = JSON)
    VaultKeyResponse getVault(CurrentUser user) {
        var key = vault.get(personIdOf(user));
        return VaultKeyResponse.from(key);
    }

    @CreateVaultOperation
    @PostMapping(path = VAULT, consumes = JSON)
    @ResponseStatus(HttpStatus.CREATED)
    void createVault(@Valid @RequestBody VaultKeyRequest request, CurrentUser user) {
        var key = request.toKey();
        vault.create(personIdOf(user), key);
    }

    @ReplaceVaultOperation
    @PutMapping(path = VAULT, consumes = JSON)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void replaceVault(@Valid @RequestBody VaultKeyRequest request, CurrentUser user) {
        var key = request.toKey();
        vault.replace(personIdOf(user), key);
    }

    @DeleteVaultOperation
    @DeleteMapping(path = VAULT)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteVault(CurrentUser user) {
        vault.delete(personIdOf(user));
    }

    @RecordVaultEventOperation
    @PostMapping(path = EVENTS, consumes = JSON)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void recordVaultEvent(
            @Valid @RequestBody VaultEventRequest request, CurrentUser user, HttpServletRequest httpRequest) {
        String address = httpRequest.getRemoteAddr();
        vault.record(personIdOf(user), request.event(), address);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
