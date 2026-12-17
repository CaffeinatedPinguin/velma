package dev.velma.tokens;

/** A freshly created token: the full value is returned only here and is never stored. */
public record CreatedApiToken(ApiToken apiToken, String token) {

    /** The full token value never reaches a log or an exception message. */
    @Override
    public String toString() {
        return "CreatedApiToken[apiToken=" + apiToken + ", token=<redacted>]";
    }
}
