package dev.velma.files;

import java.io.InputStream;

/** One attachment upload; the declared content type of the client is deliberately not part of it. */
public record FileUpload(String fileName, InputStream content) {}
