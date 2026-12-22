package dev.velma.payments;

/** The kind of a payment method; it decides which detail fields the method may carry. */
public enum PaymentMethodType {
    CARD,
    BANK_ACCOUNT,
    PAYPAL,
    CASH,
    OTHER
}
