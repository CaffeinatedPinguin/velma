package dev.velma.notifications;

import java.net.URI;
import java.util.Optional;
import org.jspecify.annotations.Nullable;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * The optional public address of this instance. A link in a notification exists only when the
 * operator sets {@code velma.public-url} to an http or https address; the stored value is checked at
 * startup (ADR 0013).
 */
public final class PublicUrl {

    private static final String HTTP = "http";

    private static final String HTTPS = "https";

    private final @Nullable URI base;

    public PublicUrl(@Nullable String publicUrl) {
        this.base = parse(publicUrl);
    }

    /** The absolute link for an application-relative path, empty without a public address or when too long. */
    public Optional<String> link(String relativeUrl) {
        URI baseUri = base;
        if (baseUri == null) {
            return Optional.empty();
        }

        String link = linkOf(baseUri, relativeUrl);
        return link.codePointCount(0, link.length()) > PushoverLimits.URL_MAX_LENGTH
                ? Optional.empty()
                : Optional.of(link);
    }

    private static String linkOf(URI baseUri, String relativeUrl) {
        return UriComponentsBuilder.fromUri(baseUri).path(relativeUrl).build().toUriString();
    }

    private static @Nullable URI parse(@Nullable String publicUrl) {
        if (publicUrl == null || publicUrl.isBlank()) {
            return null;
        }

        String value = publicUrl.trim();
        if (value.endsWith("/")) {
            value = value.substring(0, value.length() - 1);
        }

        URI uri;
        try {
            uri = URI.create(value);
        } catch (IllegalArgumentException invalid) {
            throw new IllegalStateException("velma.public-url must be an http or https URL with a host.", invalid);
        }

        String scheme = uri.getScheme();
        boolean http = HTTP.equalsIgnoreCase(scheme) || HTTPS.equalsIgnoreCase(scheme);
        if (!http || uri.getHost() == null) {
            throw new IllegalStateException("velma.public-url must be an http or https URL with a host.");
        }

        return uri;
    }
}
