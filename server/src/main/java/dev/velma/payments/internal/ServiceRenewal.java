package dev.velma.payments.internal;

import dev.velma.payments.PaymentServiceDraft;
import dev.velma.payments.domain.ScheduleRule;
import java.time.LocalDate;

/**
 * The new service of a renewal with the day it is made on.
 *
 * @param draft the fields of the new service
 * @param rule the rhythm of the new service
 * @param today today in the zone of the person
 */
public record ServiceRenewal(PaymentServiceDraft draft, ScheduleRule rule, LocalDate today) {}
