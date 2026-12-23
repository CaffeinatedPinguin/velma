package dev.velma.files.web;

import dev.velma.files.FileTypes;
import dev.velma.files.StoredFile;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/**
 * Builds the download response from server-side metadata only. The caller opens the content stream
 * before building the response; the framework closes it after copying, nothing is loaded into memory.
 */
final class DownloadResponse {

    private static final String CONTENT_SECURITY_POLICY = "Content-Security-Policy";

    private static final String X_CONTENT_TYPE_OPTIONS = "X-Content-Type-Options";

    private static final String SANDBOX_POLICY = "sandbox allow-downloads";

    private static final String NOSNIFF = "nosniff";

    private DownloadResponse() {}

    static ResponseEntity<Resource> of(StoredFile file, InputStream content) {
        HttpHeaders headers = headersOf(file);
        Resource resource = new InputStreamResource(content);

        return new ResponseEntity<>(resource, headers, HttpStatus.OK);
    }

    private static HttpHeaders headersOf(StoredFile file) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentDisposition(dispositionOf(file));
        headers.setContentType(mediaTypeOf(file));
        headers.setContentLength(file.sizeBytes());
        headers.set(X_CONTENT_TYPE_OPTIONS, NOSNIFF);
        headers.set(CONTENT_SECURITY_POLICY, SANDBOX_POLICY);

        return headers;
    }

    private static ContentDisposition dispositionOf(StoredFile file) {
        return ContentDisposition.attachment()
                .filename(file.originalName(), StandardCharsets.UTF_8)
                .build();
    }

    private static MediaType mediaTypeOf(StoredFile file) {
        String contentType = file.contentType();
        if (!FileTypes.isAllowed(contentType)) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }

        return MediaType.parseMediaType(contentType);
    }
}
