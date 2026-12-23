package dev.velma.notifications;

import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.MessageSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.support.ResourceBundleMessageSource;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

/** Registers the operator settings and the single HTTP client of the notifications module. */
@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties({
    NotificationProperties.class,
    NotificationEncryptionProperties.class,
    PushoverProperties.class
})
class NotificationConfiguration {

    @Bean
    NotificationEncryption notificationEncryption(NotificationEncryptionProperties properties) {
        return new NotificationEncryption(properties);
    }

    /**
     * The texts of the notifications ({@code messages_pl.properties}, {@code messages_en.properties}). Spring Boot
     * configures its own source only when a bundle without a language suffix exists, so the module registers it.
     */
    @Bean
    MessageSource messageSource() {
        ResourceBundleMessageSource source = new ResourceBundleMessageSource();
        source.setBasename("messages");
        source.setDefaultEncoding(StandardCharsets.UTF_8.name());
        source.setFallbackToSystemLocale(false);

        return source;
    }

    @Bean
    PublicUrl publicUrl(@Value("${velma.public-url:}") String publicUrl) {
        return new PublicUrl(publicUrl);
    }

    @Bean
    RestClient pushoverRestClient(PushoverProperties properties) {
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(properties.connectTimeout())
                .build();

        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(properties.readTimeout());

        return RestClient.builder().requestFactory(requestFactory).build();
    }
}
