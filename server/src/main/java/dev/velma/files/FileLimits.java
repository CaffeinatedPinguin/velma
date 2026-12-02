package dev.velma.files;

/** The maximum length of the original file name kept in metadata. */
public final class FileLimits {

    public static final int FILE_NAME_MAX_LENGTH = 255;

    private FileLimits() {}

    /** Returns the accepted file name length; the entity column uses the constant directly. */
    public static int fileNameMaxLength() {
        return FILE_NAME_MAX_LENGTH;
    }
}
