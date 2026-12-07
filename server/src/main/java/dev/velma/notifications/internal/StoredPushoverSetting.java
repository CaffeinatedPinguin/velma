package dev.velma.notifications.internal;

/** The encrypted Pushover values of one person; the entity stays in the store. */
public record StoredPushoverSetting(String applicationToken, String userKey) {

    /** Even the ciphertext stays out of any log line or exception message. */
    @Override
    public String toString() {
        return "StoredPushoverSetting[applicationToken=<redacted>, userKey=<redacted>]";
    }
}
