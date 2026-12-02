package dev.velma.files;

import java.util.Set;
import org.springframework.http.MediaType;

/** The closed set of attachment types accepted at upload and safe to serve on download. */
public final class FileTypes {

    public static final String PDF = MediaType.APPLICATION_PDF_VALUE;

    public static final String JPEG = MediaType.IMAGE_JPEG_VALUE;

    public static final String PNG = MediaType.IMAGE_PNG_VALUE;

    public static final String WEBP = "image/webp";

    public static final String PLAIN_TEXT = MediaType.TEXT_PLAIN_VALUE;

    private static final Set<String> ALLOWED = Set.of(PDF, JPEG, PNG, WEBP, PLAIN_TEXT);

    private FileTypes() {}

    /** The closed allowlist; the detector test keeps its detection paths in sync with this set. */
    static Set<String> allowed() {
        return ALLOWED;
    }

    /** Tells whether a content type may be served as-is instead of {@code application/octet-stream}. */
    public static boolean isAllowed(String contentType) {
        return ALLOWED.contains(contentType);
    }
}
