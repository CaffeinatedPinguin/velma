package dev.velma.vault;

/** What the browser reports about its private session. */
public enum VaultEvent {
    UNLOCKED,
    LOCKED_BY_USER,
    LOCKED_BY_TIMEOUT
}
