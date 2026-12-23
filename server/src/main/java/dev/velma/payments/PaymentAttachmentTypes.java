package dev.velma.payments;

import dev.velma.files.FileTypes;
import java.util.Set;

/** The types a payment attachment may have: documents and scans only; plain text is rejected here. */
public final class PaymentAttachmentTypes {

    /** PDF, JPEG, PNG and WEBP, decided by content and extension in the files module. */
    public static final Set<String> ACCEPTED = Set.of(FileTypes.PDF, FileTypes.JPEG, FileTypes.PNG, FileTypes.WEBP);

    private PaymentAttachmentTypes() {}
}
