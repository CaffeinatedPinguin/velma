package dev.velma.payments.domain;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/**
 * Whether a month of a service still waits for an invoice. {@code MISSING_INVOICE} has one key per
 * service and month, so it stays while any period of that month waits and goes only when none does.
 */
public final class MissingInvoicePolicy {

    private MissingInvoicePolicy() {}

    /**
     * Whether some period of the month waits: a period of the rhythm (from its effective date up to the last
     * generated day) that has no occurrence yet or whose occurrence is {@code AWAITING_INVOICE}. A rhythm
     * with due dates never waits for an invoice.
     *
     * @param statuses the status of the stored scheduled occurrence of each period
     * @param generationEnd the last day periods exist for, or {@code null}
     */
    public static boolean monthWaits(
            ScheduleRule rule,
            @Nullable LocalDate generationEnd,
            YearMonth month,
            Map<LocalDate, PaymentStatus> statuses) {
        if (rule.variant().hasDueDate()) {
            return false;
        }
        LocalDate from = month.atDay(1).isBefore(rule.effectiveFrom()) ? rule.effectiveFrom() : month.atDay(1);
        LocalDate to = generationEnd != null && generationEnd.isBefore(month.atEndOfMonth())
                ? generationEnd
                : month.atEndOfMonth();
        for (LocalDate period : PaymentScheduleCalculator.periodsBetween(rule, from, to)) {
            PaymentStatus status = statuses.get(period);
            if (status == null || status == PaymentStatus.AWAITING_INVOICE) {
                return true;
            }
        }
        return false;
    }
}
