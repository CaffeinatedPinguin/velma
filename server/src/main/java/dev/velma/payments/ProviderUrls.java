package dev.velma.payments;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;
import java.util.Set;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;

/**
 * Checks the address of a provider with {@link URI}: absolute, {@code http} or {@code https}, with a
 * host. The server never fetches the address; the check keeps {@code javascript:}, {@code data:} and
 * scheme-relative values out of a link the client renders.
 */
@Slf4j
public final class ProviderUrls {

    private static final Set<String> ALLOWED_SCHEMES = Set.of("http", "https");

    private ProviderUrls() {}

    /** Whether the value is an absolute http or https address with a host. */
    public static boolean isValid(String value) {
        try {
            URI uri = new URI(value);
            return uri.isAbsolute() && isWebScheme(uri.getScheme()) && hasHost(uri.getHost());
        } catch (URISyntaxException exception) {
            log.debug("The provider address is not a valid URI.", exception);
            return false;
        }
    }

    private static boolean isWebScheme(@Nullable String scheme) {
        return scheme != null && ALLOWED_SCHEMES.contains(scheme.toLowerCase(Locale.ROOT));
    }

    private static boolean hasHost(@Nullable String host) {
        return host != null && !host.isBlank();
    }
}
