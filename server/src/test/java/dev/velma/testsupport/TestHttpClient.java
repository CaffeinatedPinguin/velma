package dev.velma.testsupport;

import java.io.IOException;
import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;

/** A stateful HTTP client for the login tests: it keeps the cookies and sends the CSRF header. */
public final class TestHttpClient {

    private static final String CSRF_COOKIE = "XSRF-TOKEN";

    private static final String CSRF_HEADER = "X-XSRF-TOKEN";

    private final HttpClient client;

    private final String baseUrl;

    private final Map<String, String> cookies = new LinkedHashMap<>();

    private final Map<String, String> headers = new LinkedHashMap<>();

    public TestHttpClient(int port) {
        this(port, null);
    }

    public TestHttpClient(int port, @Nullable String localAddress) {
        this.baseUrl = "http://127.0.0.1:" + port;
        this.client = clientWith(localAddress);
    }

    public void withCookie(String name, String value) {
        cookies.put(name, value);
    }

    public void withHeader(String name, String value) {
        headers.put(name, value);
    }

    public @Nullable String cookie(String name) {
        return cookies.get(name);
    }

    public HttpResponse<String> get(String path) throws IOException, InterruptedException {
        return send("GET", path, null);
    }

    public HttpResponse<String> post(String path, String json) throws IOException, InterruptedException {
        return send("POST", path, json);
    }

    private HttpResponse<String> send(String method, String path, @Nullable String body)
            throws IOException, InterruptedException {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(baseUrl + path));
        headers.forEach(request::header);
        addCookies(request);
        addCsrfHeader(request);
        if (body == null) {
            request.method(method, BodyPublishers.noBody());
        } else {
            request.header("Content-Type", "application/json").method(method, BodyPublishers.ofString(body));
        }

        HttpResponse<String> response = client.send(request.build(), HttpResponse.BodyHandlers.ofString());
        storeCookies(response);

        return response;
    }

    private void addCookies(HttpRequest.Builder request) {
        if (!cookies.isEmpty()) {
            String header = cookies.entrySet().stream()
                    .map(entry -> entry.getKey() + "=" + entry.getValue())
                    .collect(Collectors.joining("; "));

            request.header("Cookie", header);
        }
    }

    private void addCsrfHeader(HttpRequest.Builder request) {
        Optional.ofNullable(cookies.get(CSRF_COOKIE)).ifPresent(token -> request.header(CSRF_HEADER, token));
    }

    private void storeCookies(HttpResponse<String> response) {
        for (String setCookie : response.headers().allValues("Set-Cookie")) {
            String pair = setCookie.split(";", 2)[0];
            int separator = pair.indexOf('=');
            if (separator > 0) {
                cookies.put(pair.substring(0, separator), pair.substring(separator + 1));
            }
        }
    }

    private static HttpClient clientWith(@Nullable String localAddress) {
        HttpClient.Builder builder = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER);
        if (localAddress != null) {
            try {
                builder.localAddress(InetAddress.getByName(localAddress));
            } catch (UnknownHostException exception) {
                throw new IllegalArgumentException("Unknown local address " + localAddress, exception);
            }
        }

        return builder.build();
    }
}
