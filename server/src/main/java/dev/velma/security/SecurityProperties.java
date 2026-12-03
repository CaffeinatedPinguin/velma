package dev.velma.security;

import dev.velma.security.local.LocalAccount;
import java.time.Duration;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Instance settings of the login flows, the local accounts and the absolute session age. */
@ConfigurationProperties(prefix = "velma.security")
public record SecurityProperties(String identityClaim, Duration sessionMaxAge, List<LocalAccount> localAccounts) {

    public SecurityProperties {
        localAccounts = localAccounts == null ? List.of() : List.copyOf(localAccounts);
        Set<String> usernames = new HashSet<>();
        for (LocalAccount account : localAccounts) {
            if (!usernames.add(account.username())) {
                throw new IllegalArgumentException("A local account username is defined more than once.");
            }
        }
    }
}
