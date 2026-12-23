package dev.velma.payments.internal;

import java.time.LocalDate;
import java.util.UUID;

/** A period of a service that has an occurrence. */
record ServicePeriod(UUID serviceId, LocalDate period) {}
