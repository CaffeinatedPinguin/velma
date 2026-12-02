package dev.velma.files;

import java.io.InputStream;
import java.util.UUID;

/** The binary storage of attachment content; the database keeps only the metadata. */
public interface FileStorage {

    /** Writes the content under the server-generated key, replacing any previous file. */
    void store(UUID key, InputStream content);

    /** Opens the content stored under the key. */
    InputStream open(UUID key);

    /** Deletes the content stored under the key; a missing file is not an error. */
    void delete(UUID key);
}
