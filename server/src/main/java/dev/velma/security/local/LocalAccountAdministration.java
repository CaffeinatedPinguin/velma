package dev.velma.security.local;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.identity.IdentityLimits;
import dev.velma.identity.LocalAccount;
import dev.velma.identity.PersonService;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.security.session.UserSessions;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import dev.velma.web.CurrentUser;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public final class LocalAccountAdministration {

    private final PersonService persons;
    private final LocalPassword passwords;
    private final UserSessions sessions;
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
            throw new ApiException(LocalPasswordError.LOCAL_USERNAME_TAKEN);
        }
        events.record(SecurityEventKind.LOCAL_USER_CREATED, SecurityEventReason.ADMIN_ACTION, actor, address);
        return account;
    }

    public void reset(UUID id, String temporaryPassword, Authentication actor, String address) {
        validateTemporaryPassword(temporaryPassword);
        LocalAccount account = persons.findLocalAccount(id).orElseThrow(() -> new ApiException(CommonError.NOT_FOUND));
        String hash = passwords.encode(temporaryPassword);
        if (!persons.updateLocalPassword(id, account.version(), hash, true)) {
            throw new ApiException(LocalPasswordError.CREDENTIAL_CONFLICT);
        }
        if (account.personId() != null) {
            UUID personId = account.personId().value();
            sessions.revokeOthers(new CurrentUser(personId), null, address);
        }
        events.record(SecurityEventKind.LOCAL_PASSWORD_RESET, SecurityEventReason.ADMIN_ACTION, actor, address);
    }

    private static void validateUsername(String username) {
        if (username == null
                || username.isBlank()
                || IdentityLimits.isTooLong(username, IdentityLimits.LOCAL_USERNAME_MAX_LENGTH)) {
            throw new ApiException(CommonError.BAD_REQUEST);
        }
    }

    private static void validateTemporaryPassword(String password) {
        if (!LocalPassword.isValidNewPassword(password)) {
            throw new ApiException(LocalPasswordError.INVALID_PASSWORD);
        }
    }
}
