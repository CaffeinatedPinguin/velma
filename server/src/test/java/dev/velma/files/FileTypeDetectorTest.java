package dev.velma.files;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.files.internal.FileTypeDetector;
import dev.velma.web.ApiException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

class FileTypeDetectorTest {

    private static final byte[] PNG_SIGNATURE = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

    private static final byte[] JPEG_SIGNATURE = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0};

    private static final byte[] PDF_SIGNATURE = "%PDF-1.7\n".getBytes(StandardCharsets.US_ASCII);

    private static final byte[] ZIP_SIGNATURE = {0x50, 0x4B, 0x03, 0x04, 0x14, 0x00};

    /**
     * One reachable detector path per allowlisted content type. Adding a type on only one side
     * (the allowlist or this registry) fails the consistency test below.
     */
    private static final Map<String, DetectionSample> DETECTION_SAMPLES = Map.of(
            FileTypes.PDF, new DetectionSample("invoice.pdf", PDF_SIGNATURE),
            FileTypes.JPEG, new DetectionSample("photo.jpg", JPEG_SIGNATURE),
            FileTypes.PNG, new DetectionSample("photo.png", PNG_SIGNATURE),
            FileTypes.WEBP, new DetectionSample("image.webp", webp()),
            FileTypes.PLAIN_TEXT, new DetectionSample("notes.txt", bytes("hello\n")));

    @ParameterizedTest
    @MethodSource("allowedTypes")
    void everyAllowedTypeHasADetectionPathAndTheDetectorOnlyReturnsAllowedTypes(String expectedType) {
        // given
        DetectionSample sample = Objects.requireNonNull(
                DETECTION_SAMPLES.get(expectedType), () -> "detection sample for " + expectedType);

        // when
        String detected = FileTypeDetector.detect(sample.fileName(), sample.content());

        // then
        assertThat(detected).isEqualTo(expectedType);
        assertThat(FileTypes.isAllowed(detected)).isTrue();
    }

    @Test
    void theAllowlistAndTheDetectionSamplesCoverTheSameTypes() {
        assertThat(FileTypes.allowed()).containsExactlyInAnyOrderElementsOf(DETECTION_SAMPLES.keySet());
    }

    private static Stream<String> allowedTypes() {
        return FileTypes.allowed().stream();
    }

    @Test
    void acceptsPdfJpegPngWebpAndPlainText() {
        // given
        byte[] webp = webp();
        byte[] text = bytes("hello\n");

        // when
        String pdf = FileTypeDetector.detect("invoice.pdf", PDF_SIGNATURE);
        String jpeg = FileTypeDetector.detect("photo.jpg", JPEG_SIGNATURE);
        String png = FileTypeDetector.detect("photo.png", PNG_SIGNATURE);
        String webpType = FileTypeDetector.detect("image.webp", webp);
        String textType = FileTypeDetector.detect("notes.txt", text);

        // then
        assertThat(pdf).isEqualTo("application/pdf");
        assertThat(jpeg).isEqualTo("image/jpeg");
        assertThat(png).isEqualTo("image/png");
        assertThat(webpType).isEqualTo("image/webp");
        assertThat(textType).isEqualTo("text/plain");
    }

    @Test
    void rejectsHtmlEvenWhenTheExtensionClaimsPng() {
        assertNotAllowed(() -> FileTypeDetector.detect("x.png", bytes("<!doctype html><html></html>")));
    }

    @Test
    void rejectsSvgEvenWhenTheExtensionClaimsPng() {
        assertNotAllowed(() -> FileTypeDetector.detect("x.png", bytes("<svg xmlns=\"http://www.w3.org/2000/svg\"/>")));
    }

    @Test
    void rejectsSvgAfterABomAndLeadingWhitespace() {
        assertNotAllowed(() ->
                FileTypeDetector.detect("notes.txt", bytes("\uFEFF  <svg xmlns=\"http://www.w3.org/2000/svg\"/>")));
    }

    @Test
    void acceptsPdfThatMentionsHtmlInItsBody() {
        // given
        byte[] content = bytes("%PDF-1.7\n<html> is just text inside the document\n%%EOF\n");

        // when
        String detected = FileTypeDetector.detect("invoice.pdf", content);

        // then
        assertThat(detected).isEqualTo("application/pdf");
    }

    @Test
    void rejectsPlainTextThatStartsWithHtml() {
        assertNotAllowed(() -> FileTypeDetector.detect("notes.txt", bytes("<html><body>attack</body></html>")));
    }

    @Test
    void acceptsPlainTextThatOnlyMentionsHtmlLater() {
        // given
        byte[] content = bytes("The tag <html> is mentioned in this note.\n");

        // when
        String detected = FileTypeDetector.detect("notes.txt", content);

        // then
        assertThat(detected).isEqualTo("text/plain");
    }

    @Test
    void rejectsAMismatchedExtensionAndSignature() {
        // when
        assertNotAllowed(() -> FileTypeDetector.detect("x.png", PDF_SIGNATURE));

        // then
        assertNotAllowed(() -> FileTypeDetector.detect("x.pdf", bytes("plain text")));
    }

    @Test
    void rejectsZipAndInvalidUtf8Text() {
        // given
        byte[] invalidUtf8 = {(byte) 0xC3, 0x28};

        // when
        assertNotAllowed(() -> FileTypeDetector.detect("archive.zip", ZIP_SIGNATURE));

        // then
        assertNotAllowed(() -> FileTypeDetector.detect("notes.txt", invalidUtf8));
    }

    @Test
    void rejectsTextWithNullBytes() {
        assertNotAllowed(() -> FileTypeDetector.detect("notes.txt", new byte[] {'a', 0, 'b'}));
    }

    private static void assertNotAllowed(ThrowingCallable call) {
        assertThatThrownBy(call)
                .isInstanceOfSatisfying(
                        ApiException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(FileError.FILE_TYPE_NOT_ALLOWED));
    }

    private record DetectionSample(String fileName, byte[] content) {}

    private static byte[] webp() {
        byte[] content = new byte[16];
        byte[] riff = bytes("RIFF");
        byte[] webp = bytes("WEBP");
        System.arraycopy(riff, 0, content, 0, riff.length);
        System.arraycopy(webp, 0, content, 8, webp.length);
        return content;
    }

    private static byte[] bytes(String value) {
        return value.getBytes(StandardCharsets.UTF_8);
    }
}
