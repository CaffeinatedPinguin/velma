package dev.velma.security.local;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.identity.IdentityLimits;
import dev.velma.identity.LocalAccount;
import dev.velma.identity.PersonService;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public final class LocalAccountAdministration {

    private final PersonService persons;
    private final LocalPassword passwords;
    private final SecurityEventRecorder events;

    public List<LocalAccount> list() {
        return persons.listLocalAccounts();
    }

    public LocalAccount create(String username, String temporaryPassword, Authentication actor, String address) {
        validateUsername(username);
        validateTemporaryPassword(temporaryPassword);
        LocalAccount account;
        try {
            account = persons.createLocalAccount(username, passwords.encode(temporaryPassword));
        } catch (DataIntegrityViolationException _) {
            log.debug("Rejected a local account: the username is already taken.");
            throw new ApiException(LocalPasswordError.LOCAL_USERNAME_TAKEN);
        }

        events.record(SecurityEventKind.LOCAL_USER_CREATED, SecurityEventReason.ADMIN_ACTION, actor, address);
        return account;
    }

    public void reset(UUID id, String temporaryPassword, Authentication actor, String address) {
        validateTemporaryPassword(temporaryPassword);
        LocalAccount account = persons.findLocalAccount(id).orElseThrow(() -> {
            log.debug("Rejected a password reset: local account {} does not exist.", id);
            return new ApiException(CommonError.NOT_FOUND);
        });

        String hash = passwords.encode(temporaryPassword);
        // Migration 0028 removes all sessions in this same database statement.
        if (!persons.updateLocalPassword(id, account.version(), hash, true)) {
            log.debug("Rejected a password reset of local account {}: the credentials changed concurrently.", id);
            throw new ApiException(LocalPasswordError.CREDENTIAL_CONFLICT);
        }

        events.record(SecurityEventKind.LOCAL_PASSWORD_RESET, SecurityEventReason.ADMIN_ACTION, actor, address);
    }

    private static void validateUsername(String username) {
        if (username == null
                || username.isBlank()
                || IdentityLimits.isTooLong(username, IdentityLimits.LOCAL_USERNAME_MAX_LENGTH)) {
            log.debug("Rejected a local account: the username is blank or too long.");
            throw new ApiException(CommonError.BAD_REQUEST);
        }
    }

    private static void validateTemporaryPassword(String password) {
        if (!LocalPassword.isValidNewPassword(password)) {
            log.debug("Rejected a temporary password: it does not meet the rules.");
            throw new ApiException(LocalPasswordError.INVALID_PASSWORD);
        }
    }
}
