package dev.velma.files;

/** The column lengths shared by the file metadata and the stored file entity. */
public final class FileLimits {

    public static final int FILE_NAME_MAX_LENGTH = 255;

    public static final int CONTENT_TYPE_MAX_LENGTH = 100;

    public static final int SHA256_LENGTH = 64;

    private FileLimits() {}

    /** Whether the file name has more code points than the metadata column keeps. */
    public static boolean isFileNameTooLong(String fileName) {
        return fileName.codePointCount(0, fileName.length()) > FILE_NAME_MAX_LENGTH;
    }
}
