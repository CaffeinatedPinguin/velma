package dev.velma.payments;

/**
 * An occurrence with the properties computed on the day of the request.
 *
 * @param overdue whether it is {@code EXPECTED} with a due date before today in the zone of the person
 */
public record PaymentOccurrenceView(PaymentOccurrence occurrence, boolean overdue) {}
