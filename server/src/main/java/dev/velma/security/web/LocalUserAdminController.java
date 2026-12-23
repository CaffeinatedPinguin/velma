package dev.velma.security.web;

import dev.velma.identity.LocalAccount;
import dev.velma.security.local.LocalAccountAdministration;
import dev.velma.web.ApiPaths;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Administration of persisted local accounts. Account hashes never cross the API boundary. */
@Tag(name = "admin")
@RestController
@RequiredArgsConstructor
final class LocalUserAdminController {

    private final LocalAccountAdministration accounts;

    @ListLocalUsersOperation
    @ApiResponse(responseCode = "200", description = "The local accounts.")
    @ApiResponse(responseCode = "403", description = "Administrator role required.")
    @GetMapping(path = ApiPaths.ADMIN_USERS, produces = MediaType.APPLICATION_JSON_VALUE)
    List<LocalUserResponse> list() {
        return accounts.list().stream().map(LocalUserResponse::of).toList();
    }

    @CreateLocalUserOperation
    @ApiResponse(responseCode = "400", description = "Invalid username or temporary password.")
    @ApiResponse(responseCode = "409", description = "Username taken.")
    @PostMapping(
            path = ApiPaths.ADMIN_USERS,
            produces = MediaType.APPLICATION_JSON_VALUE,
            consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    LocalUserResponse create(
            @RequestBody NewLocalAccountRequest request, Authentication actor, HttpServletRequest httpRequest) {
        LocalAccount account =
                accounts.create(request.username(), request.temporaryPassword(), actor, httpRequest.getRemoteAddr());

        return LocalUserResponse.of(account);
    }

    @ResetLocalPasswordOperation
    @ApiResponse(responseCode = "400", description = "Invalid temporary password.")
    @ApiResponse(responseCode = "404", description = "Unknown local account.")
    @ApiResponse(responseCode = "409", description = "The password changed concurrently.")
    @PostMapping(path = ApiPaths.ADMIN_USERS + "/{id}/reset-password", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resetPassword(
            @PathVariable UUID id,
            @RequestBody ResetPasswordRequest request,
            Authentication actor,
            HttpServletRequest httpRequest) {
        accounts.reset(id, request.temporaryPassword(), actor, httpRequest.getRemoteAddr());
    }

    record NewLocalAccountRequest(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
            String username,

            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, accessMode = Schema.AccessMode.WRITE_ONLY)
            String temporaryPassword) {}

    record ResetPasswordRequest(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, accessMode = Schema.AccessMode.WRITE_ONLY)
            String temporaryPassword) {}

    record LocalUserResponse(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
            UUID id,

            @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
            String username,

            @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
            boolean mustChangePassword) {
        private static LocalUserResponse of(LocalAccount account) {
            return new LocalUserResponse(account.accountId(), account.username(), account.mustChangePassword());
        }
    }
}
