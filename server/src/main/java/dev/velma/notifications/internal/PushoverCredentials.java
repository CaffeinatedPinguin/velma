package dev.velma.notifications.internal;

/** The decrypted Pushover keys used for one send; they never leave this module. */
record PushoverCredentials(String applicationToken, String userKey) {

    /** The keys may never reach a log or an exception message. */
    @Override
    public String toString() {
        return "PushoverCredentials[applicationToken=<redacted>, userKey=<redacted>]";
    }
}
