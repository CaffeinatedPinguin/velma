package dev.velma.payments;

import org.jspecify.annotations.Nullable;

/**
 * The provider and transfer data of a service; every part is optional text. Blank values are stored
 * as {@code null}; the constructor is the single place a value becomes its stored form.
 *
 * @param url the provider site; the service checks that it is an absolute http or https address
 */
public record ProviderDetails(
        @Nullable String url,
        @Nullable String login,
        @Nullable String customerNumber,
        @Nullable String phone,
        @Nullable String recipient,
        @Nullable String accountNumber,
        @Nullable String transferTitle) {

    /** No provider data at all. */
    public static final ProviderDetails EMPTY = new ProviderDetails(null, null, null, null, null, null, null);

    public ProviderDetails {
        url = stripped(url);
        login = stripped(login);
        customerNumber = stripped(customerNumber);
        phone = stripped(phone);
        recipient = stripped(recipient);
        accountNumber = stripped(accountNumber);
        transferTitle = stripped(transferTitle);
    }

    private static @Nullable String stripped(@Nullable String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
