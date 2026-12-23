package dev.velma.payments;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;
import java.util.Set;

/**
 * Checks the address of a provider with {@link URI}: absolute, {@code http} or {@code https}, with a
 * host. The server never fetches the address; the check keeps {@code javascript:}, {@code data:} and
 * scheme-relative values out of a link the client renders.
 */
public final class ProviderUrls {

    private static final Set<String> ALLOWED_SCHEMES = Set.of("http", "https");

    private ProviderUrls() {}

    /** Whether the value is an absolute http or https address with a host. */
    public static boolean isValid(String value) {
        try {
            URI uri = new URI(value);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            return uri.isAbsolute()
                    && scheme != null
                    && ALLOWED_SCHEMES.contains(scheme.toLowerCase(Locale.ROOT))
                    && host != null
                    && !host.isBlank();
        } catch (URISyntaxException exception) {
            return false;
        }
    }
}
