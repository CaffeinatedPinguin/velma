package dev.velma.files;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.files.internal.FileTypeDetector;
import dev.velma.web.ApiException;
import java.nio.charset.StandardCharsets;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.Test;

class FileTypeDetectorTest {

    private static final byte[] PNG_SIGNATURE = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

    private static final byte[] JPEG_SIGNATURE = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0};

    private static final byte[] PDF_SIGNATURE = "%PDF-1.7\n".getBytes(StandardCharsets.US_ASCII);

    private static final byte[] ZIP_SIGNATURE = {0x50, 0x4B, 0x03, 0x04, 0x14, 0x00};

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
