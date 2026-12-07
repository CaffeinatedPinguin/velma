package dev.velma.notifications;

import java.net.http.HttpClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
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
