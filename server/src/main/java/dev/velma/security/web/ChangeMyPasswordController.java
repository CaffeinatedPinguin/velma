package dev.velma.security.web;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.identity.LocalAccount;
import dev.velma.identity.PersonService;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.security.local.LocalLoginSession;
import dev.velma.security.local.LocalPassword;
import dev.velma.security.local.LocalPasswordError;
import dev.velma.security.local.LocalPersonUser;
import dev.velma.security.session.UserSessions;
import dev.velma.web.ApiException;
import dev.velma.web.ApiPaths;
import dev.velma.web.CommonError;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Changes local credentials, revokes sibling sessions, and rotates this session and its CSRF token. */
@Slf4j
@RestController
@RequiredArgsConstructor
final class ChangeMyPasswordController {

    private final PersonService persons;

    private final LocalPassword passwords;

    private final LocalLoginSession loginSession;

    private final UserSessions sessions;

    private final SecurityEventRecorder events;

    @ChangeMyPasswordOperation
    @PostMapping(path = ApiPaths.CHANGE_PASSWORD, consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void change(
            @RequestBody ChangePasswordRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        LocalPersonUser user = localUser(authentication);
        LocalAccount account = currentAccount(user);
        verifyCurrentPassword(request.currentPassword(), account);
        verifyNewPassword(request.newPassword(), account);
        String newPasswordHash = passwords.encode(request.newPassword());
        boolean updated = persons.updateLocalPassword(account.accountId(), account.version(), newPasswordHash, false);
        if (!updated) {
            log.debug(
                    "Rejected a password change of account {}: the credentials changed concurrently.",
                    account.accountId());

            throw new ApiException(CommonError.UNAUTHENTICATED);
        }

        Authentication refreshed = refreshedAuthentication(user, authentication);
        HttpSession session = httpRequest.getSession(false);
        String currentSessionId = session == null ? null : session.getId();
        CurrentUser currentUser = new CurrentUser(user.personId());
        String clientAddress = httpRequest.getRemoteAddr();
        sessions.revokeOthers(currentUser, currentSessionId, clientAddress);
        loginSession.establish(refreshed, httpRequest, httpResponse);
        events.record(
                SecurityEventKind.LOCAL_PASSWORD_CHANGED, SecurityEventReason.USER_ACTION, refreshed, clientAddress);
    }

    private LocalPersonUser localUser(Authentication authentication) {
        if (authentication.getPrincipal() instanceof LocalPersonUser user && user.accountId() != null) {
            return user;
        }

        log.debug("Rejected a password change: the caller does not use a local account.");
        throw new ApiException(CommonError.BAD_REQUEST);
    }

    private LocalAccount currentAccount(LocalPersonUser user) {
        LocalAccount account = persons.findLocalAccount(user.accountId())
                .orElseThrow(() -> new ApiException(CommonError.UNAUTHENTICATED));

        if (account.version() != user.credentialVersion()) {
            log.debug(
                    "Rejected a password change of account {}: the session credentials are stale.",
                    account.accountId());

            throw new ApiException(CommonError.UNAUTHENTICATED);
        }

        return account;
    }

    private void verifyCurrentPassword(String currentPassword, LocalAccount account) {
        if (currentPassword == null
                || LocalPassword.isTooLong(currentPassword)
                || !passwords.matches(currentPassword, account.passwordHash())) {
            log.debug(
                    "Rejected a password change of account {}: the current password does not match.",
                    account.accountId());

            throw new ApiException(LocalPasswordError.PASSWORD_MISMATCH);
        }
    }

    private void verifyNewPassword(String newPassword, LocalAccount account) {
        if (!LocalPassword.isValidNewPassword(newPassword) || passwords.matches(newPassword, account.passwordHash())) {
            log.debug(
                    "Rejected a password change of account {}: the new password is invalid or unchanged.",
                    account.accountId());

            throw new ApiException(LocalPasswordError.INVALID_PASSWORD);
        }
    }

    private static Authentication refreshedAuthentication(LocalPersonUser user, Authentication authentication) {
        UUID personId = user.personId();
        UUID accountId = user.accountId();
        long nextCredentialVersion = user.credentialVersion() + 1;
        LocalPersonUser refreshedUser = new LocalPersonUser(personId, accountId, nextCredentialVersion, false);

        return UsernamePasswordAuthenticationToken.authenticated(refreshedUser, null, authentication.getAuthorities());
    }

    record ChangePasswordRequest(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, accessMode = Schema.AccessMode.WRITE_ONLY)
            String currentPassword,

            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, accessMode = Schema.AccessMode.WRITE_ONLY)
            String newPassword) {}
}
