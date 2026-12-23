package dev.velma.payments;

import java.time.Instant;
import java.util.UUID;

/** One attachment of a service or an occurrence; the content is fetched from the files endpoint. */
public record PaymentAttachment(UUID fileId, String name, String contentType, long sizeBytes, Instant createdAt) {}
