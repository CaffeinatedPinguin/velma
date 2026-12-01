package dev.velma.identity;

/** One external identity of a person: the OIDC issuer and the configured identity claim. */
public record IdentityLink(String issuer, String subject) {

    public IdentityLink {
        requireText(issuer);
        requireText(subject);
    }

    private static void requireText(String value) {
        if (value.isBlank()) {
            throw new IllegalArgumentException("An identity link part must not be blank.");
        }
    }
}
