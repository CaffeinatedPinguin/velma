package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class ProviderUrlValidationTest {

    @Test
    void acceptsAbsoluteHttpAndHttpsAddressesWithAHost() {
        // given
        List<String> valid = List.of(
                "http://provider.example.com",
                "https://provider.example.com/pay?x=1#top",
                "HTTPS://Provider.Example.com:8443/path",
                "https://[2001:db8::1]/pay");

        // when
        List<String> accepted = valid.stream().filter(ProviderUrls::isValid).toList();

        // then
        assertThat(accepted).isEqualTo(valid);
    }

    @Test
    void rejectsOtherSchemesRelativeAddressesAndAddressesWithoutAHost() {
        // given
        List<String> invalid = List.of(
                "javascript:alert(1)",
                "JaVaScRiPt:alert(1)",
                "data:text/html;base64,AAAA",
                "//evil.example.com",
                "/relative/path",
                "provider.example.com",
                "ftp://files.example.com",
                "file:///etc/passwd",
                "mailto:someone@example.com",
                "http:///path",
                "http:example.com",
                "http://",
                "https://exa mple.com",
                " https://provider.example.com",
                "");

        // when
        List<String> accepted = invalid.stream().filter(ProviderUrls::isValid).toList();

        // then
        assertThat(accepted).isEmpty();
    }
}
