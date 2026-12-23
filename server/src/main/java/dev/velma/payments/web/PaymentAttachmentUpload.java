package dev.velma.payments.web;

import dev.velma.files.FileUpload;
import java.io.IOException;
import java.io.UncheckedIOException;
import org.springframework.web.multipart.MultipartFile;

/** Converts one multipart request part into the upload the shared file workflow reads. */
final class PaymentAttachmentUpload {

    private PaymentAttachmentUpload() {}

    static FileUpload from(MultipartFile file) {
        String name = file.getOriginalFilename();
        try {
            return new FileUpload(name == null ? "" : name, file.getInputStream());
        } catch (IOException exception) {
            throw new UncheckedIOException("Cannot read the uploaded file.", exception);
        }
    }
}
