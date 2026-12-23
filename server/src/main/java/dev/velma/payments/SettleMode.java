package dev.velma.payments;

/**
 * Who marks a payment of a service as paid. {@code AUTO} means velma does it on the due date; it is
 * not the same as the informational flag that the provider renews the service by itself.
 */
public enum SettleMode {
    MANUAL,
    AUTO
}
