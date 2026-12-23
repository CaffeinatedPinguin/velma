package dev.velma.payments.web;

import dev.velma.payments.PaymentLimits;
import dev.velma.payments.ProviderDetails;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/** The provider and transfer data of a service as the API reads and writes it; every part is optional. */
record ProviderBody(
        @Schema(
                description = "The provider site; only an absolute http or https address with a host is accepted",
                example = "https://provider.example.com",
                maxLength = PaymentLimits.PROVIDER_URL_MAX_LENGTH)
        @Size(max = PaymentLimits.PROVIDER_URL_MAX_LENGTH)
        @Nullable
        String url,

        @Schema(description = "The login at the provider", maxLength = PaymentLimits.PROVIDER_LOGIN_MAX_LENGTH)
        @Size(max = PaymentLimits.PROVIDER_LOGIN_MAX_LENGTH)
        @Nullable
        String login,

        @Schema(description = "The customer number", maxLength = PaymentLimits.CUSTOMER_NUMBER_MAX_LENGTH)
        @Size(max = PaymentLimits.CUSTOMER_NUMBER_MAX_LENGTH)
        @Nullable
        String customerNumber,

        @Schema(description = "The provider phone", maxLength = PaymentLimits.PROVIDER_PHONE_MAX_LENGTH)
        @Size(max = PaymentLimits.PROVIDER_PHONE_MAX_LENGTH)
        @Nullable
        String phone,

        @Schema(description = "The recipient of the transfer", maxLength = PaymentLimits.RECIPIENT_MAX_LENGTH)
        @Size(max = PaymentLimits.RECIPIENT_MAX_LENGTH)
        @Nullable
        String recipient,

        @Schema(description = "The account number (IBAN)", maxLength = PaymentLimits.ACCOUNT_NUMBER_MAX_LENGTH)
        @Size(max = PaymentLimits.ACCOUNT_NUMBER_MAX_LENGTH)
        @Nullable
        String accountNumber,

        @Schema(description = "The title of the transfer", maxLength = PaymentLimits.TRANSFER_TITLE_MAX_LENGTH)
        @Size(max = PaymentLimits.TRANSFER_TITLE_MAX_LENGTH)
        @Nullable
        String transferTitle) {

    static ProviderBody from(ProviderDetails provider) {
        return new ProviderBody(
                provider.url(),
                provider.login(),
                provider.customerNumber(),
                provider.phone(),
                provider.recipient(),
                provider.accountNumber(),
                provider.transferTitle());
    }

    ProviderDetails toDetails() {
        return new ProviderDetails(url, login, customerNumber, phone, recipient, accountNumber, transferTitle);
    }
}
