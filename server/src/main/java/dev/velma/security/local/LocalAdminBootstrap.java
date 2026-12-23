package dev.velma.security.local;

import dev.velma.identity.IdentityLimits;
import dev.velma.identity.PersonService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
final class LocalAdminBootstrap implements ApplicationRunner {

    private final PersonService persons;
    private final LocalPassword passwords;
    private final Environment environment;

    @Override
    public void run(ApplicationArguments arguments) {
        String username = environment.getProperty("VELMA_BOOTSTRAP_ADMIN_USERNAME", "");
        String password = environment.getProperty("VELMA_BOOTSTRAP_ADMIN_PASSWORD", "");
        boolean configured = !(username.isEmpty() && password.isEmpty());
        if (!configured) {
            log.debug("Skipped the administrator bootstrap: it is not configured.");
        } else if (persons.hasLocalAccounts()) {
            log.debug("Skipped the administrator bootstrap: local accounts already exist.");
        } else {
            bootstrap(username, password);
        }
    }

    private void bootstrap(String username, String password) {
        if (username.isBlank()
                || !username.equals(username.strip())
                || IdentityLimits.isTooLong(username, IdentityLimits.LOCAL_USERNAME_MAX_LENGTH)
                || !LocalPassword.isValidNewPassword(password)) {
            throw new IllegalStateException(
                    "Set both VELMA_BOOTSTRAP_ADMIN_USERNAME and VELMA_BOOTSTRAP_ADMIN_PASSWORD "
                            + "with a valid login and a password of at least 15 characters and at most 72 UTF-8 bytes.");
        }

        persons.bootstrapAdmin(username, passwords.encode(password));
    }
}
