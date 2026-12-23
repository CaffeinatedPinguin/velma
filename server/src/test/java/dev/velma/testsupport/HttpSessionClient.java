package dev.velma.testsupport;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;

/** A real HTTP client for the session endpoints; it sends the session cookie the server issued. */
public final class HttpSessionClient {

    private final HttpClient client =
            HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER).build();

    private final String baseUrl;

    public HttpSessionClient(int port) {
        this.baseUrl = "http://localhost:" + port;
    }

    public HttpResponse<String> get(String path, String sessionCookie) throws IOException, InterruptedException {
        return client.send(request(path, sessionCookie), HttpResponse.BodyHandlers.ofString());
    }

    /** Fetches a binary response; {@code sessionCookie} null sends no session cookie. */
    public HttpResponse<byte[]> getBytes(String path, @Nullable String sessionCookie)
            throws IOException, InterruptedException {
        return client.send(request(path, sessionCookie), HttpResponse.BodyHandlers.ofByteArray());
    }

    private HttpRequest request(String path, @Nullable String sessionCookie) {
        HttpRequest.Builder request =
                HttpRequest.newBuilder(URI.create(baseUrl + path)).GET();

        if (sessionCookie != null) {
            request.header(HttpHeaders.COOKIE, sessionCookie);
        }

        return request.build();
    }

    /** The cookie value the Spring Session cookie serializer writes for a session id. */
    public static String sessionCookie(String sessionId) {
        String encoded = Base64.getEncoder().encodeToString(sessionId.getBytes(StandardCharsets.UTF_8));
        return "SESSION=" + encoded;
    }
}
