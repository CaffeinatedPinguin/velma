package dev.velma.payments.internal;

import dev.velma.payments.domain.PaymentStatus;
import java.time.LocalDate;

/** The state of the stored occurrence of one period of a service. */
public record PeriodStatus(LocalDate period, PaymentStatus status) {}
