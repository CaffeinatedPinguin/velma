package dev.velma.notifications.internal;

import java.util.UUID;

/**
 * One parameter row read for a claimed batch. The store loads all parameters of the batch with one
 * query instead of walking the lazy collection once per delivery (ADR 0003).
 */
public record DeliveryParameter(UUID deliveryId, String name, String value) {}
