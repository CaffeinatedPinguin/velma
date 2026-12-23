package dev.velma.files.internal;

import dev.velma.files.FileError;
import dev.velma.files.FileTypes;
import dev.velma.web.ApiException;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;

/**
 * Detects an allowed attachment type from the file name extension and the content signature. The
 * client-declared content type never takes part in the decision.
 */
@Slf4j
public final class FileTypeDetector {

    private static final String EXTENSION_SEPARATOR = ".";

    private static final byte[] PDF_SIGNATURE = ascii("%PDF-");

    private static final byte[] JPEG_SIGNATURE = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};

    private static final byte[] PNG_SIGNATURE = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

    private static final byte[] RIFF_SIGNATURE = ascii("RIFF");

    private static final byte[] WEBP_SIGNATURE = ascii("WEBP");

    private static final byte[] ZIP_SIGNATURE = {0x50, 0x4B, 0x03, 0x04};

    private static final int WEBP_FORMAT_OFFSET = 8;

    private static final int WEBP_MINIMUM_LENGTH = WEBP_FORMAT_OFFSET + WEBP_SIGNATURE.length;

    private static final String HTML_DOCTYPE = "<!doctype html";

    private static final String HTML_TAG = "<html";

    private static final String SVG_TAG = "<svg";

    private static final char BYTE_ORDER_MARK = '\uFEFF';

    private static final int HTML_INSPECTION_LENGTH = 32;

    private FileTypeDetector() {}

    /**
     * Returns the detected content type when the extension and the signature agree and the type is on
     * the allowlist; otherwise rejects the upload.
     */
    public static String detect(String fileName, byte[] content) {
        String expected = expectedType(extensionOf(fileName));
        String detected = detectedType(content);
        if (!expected.equals(detected)) {
            throw notAllowed();
        }

        return detected;
    }

    private static String expectedType(String extension) {
        return switch (extension) {
            case "pdf" -> FileTypes.PDF;
            case "jpg", "jpeg" -> FileTypes.JPEG;
            case "png" -> FileTypes.PNG;
            case "webp" -> FileTypes.WEBP;
            case "txt" -> FileTypes.PLAIN_TEXT;
            default -> throw notAllowed();
        };
    }

    private static String detectedType(byte[] content) {
        @Nullable String detected = null;
        if (startsWith(content, PDF_SIGNATURE)) {
            detected = FileTypes.PDF;
        } else if (startsWith(content, JPEG_SIGNATURE)) {
            detected = FileTypes.JPEG;
        } else if (startsWith(content, PNG_SIGNATURE)) {
            detected = FileTypes.PNG;
        } else if (isWebp(content)) {
            detected = FileTypes.WEBP;
        }

        if (detected != null) {
            return detected;
        }

        if (startsWith(content, ZIP_SIGNATURE)) {
            throw notAllowed();
        }

        @Nullable String text = text(content);
        if (text == null || isHtmlOrSvg(text)) {
            throw notAllowed();
        }

        return FileTypes.PLAIN_TEXT;
    }

    private static boolean isHtmlOrSvg(String text) {
        String normalized = stripLeadingBom(text).stripLeading();
        int inspected = Math.min(normalized.length(), HTML_INSPECTION_LENGTH);
        String prefix = normalized.substring(0, inspected).toLowerCase(Locale.ROOT);

        return prefix.startsWith(HTML_DOCTYPE) || prefix.startsWith(HTML_TAG) || prefix.startsWith(SVG_TAG);
    }

    private static String stripLeadingBom(String text) {
        return !text.isEmpty() && text.charAt(0) == BYTE_ORDER_MARK ? text.substring(1) : text;
    }

    private static @Nullable String text(byte[] content) {
        return hasNullByte(content) ? null : decode(content);
    }

    private static @Nullable String decode(byte[] content) {
        try {
            return StandardCharsets.UTF_8
                    .newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(content))
                    .toString();
        } catch (CharacterCodingException exception) {
            log.debug("The content is not valid UTF-8 text", exception);
            return null;
        }
    }

    private static boolean hasNullByte(byte[] content) {
        for (byte value : content) {
            if (value == 0) {
                return true;
            }
        }

        return false;
    }

    private static boolean isWebp(byte[] content) {
        return content.length >= WEBP_MINIMUM_LENGTH
                && startsWith(content, RIFF_SIGNATURE)
                && matchesAt(content, WEBP_FORMAT_OFFSET, WEBP_SIGNATURE);
    }

    private static boolean startsWith(byte[] content, byte[] signature) {
        return matchesAt(content, 0, signature);
    }

    private static boolean matchesAt(byte[] content, int offset, byte[] signature) {
        boolean matches = content.length >= offset + signature.length;
        for (int index = 0; matches && index < signature.length; index++) {
            matches = content[offset + index] == signature[index];
        }

        return matches;
    }

    private static String extensionOf(String fileName) {
        int separator = fileName.lastIndexOf(EXTENSION_SEPARATOR);
        if (separator < 0 || separator == fileName.length() - 1) {
            return "";
        }

        return fileName.substring(separator + 1).toLowerCase(Locale.ROOT);
    }

    private static byte[] ascii(String value) {
        return value.getBytes(StandardCharsets.US_ASCII);
    }

    private static ApiException notAllowed() {
        return FileError.FILE_TYPE_NOT_ALLOWED.exception();
    }
}
