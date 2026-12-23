package dev.velma.payments;

import dev.velma.payments.domain.AmountTotal;
import dev.velma.payments.domain.CurrencyTotal;
import dev.velma.payments.domain.MonthProgress;
import dev.velma.payments.domain.OccurrenceBucket;
import dev.velma.tags.Tag;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * Everything the month view and the settle session show, from one read.
 *
 * @param today today in the zone of the person
 * @param month the selected month
 * @param currencies the sums of the month per currency; carried debts of earlier months are kept apart
 * @param progress paid among all stored occurrences of the month; projections are not counted
 * @param payNow what is owed today; it does not depend on the selected month
 * @param averageMonthlyCost the current monthly rate of the active services per currency
 * @param history the settled sums of the three months before the selected one, newest first
 * @param rows the occurrences of the month and the carried overdue and waiting ones, once each
 * @param projections the periods of the month that are not generated yet; they have no id and no sums
 */
public record Dashboard(
        LocalDate today,
        YearMonth month,
        List<CurrencyTotal> currencies,
        MonthProgress progress,
        PayNow payNow,
        List<CurrencyAmount> averageMonthlyCost,
        List<MonthHistory> history,
        List<Row> rows,
        List<Projection> projections) {

    /**
     * What is owed today: due and overdue payments, with the overdue ones of every earlier month, up to the
     * end of the month of today.
     *
     * @param currencies per currency the amount to pay and the amount waiting for an invoice
     * @param overdueCount the overdue payments
     * @param queueCount the due and overdue payments: the settle session queue
     * @param awaitingCount the payments waiting for an invoice
     */
    public record PayNow(List<PayNowCurrency> currencies, int overdueCount, int queueCount, int awaitingCount) {}

    /** The owed and the awaiting amounts of one currency; a null currency collects payments without one. */
    public record PayNowCurrency(@Nullable String currency, AmountTotal toPay, AmountTotal awaitingInvoice) {}

    /** An amount of one currency. */
    public record CurrencyAmount(String currency, BigDecimal amount) {}

    /** The settled sums of one earlier month per currency; an empty total means no data. */
    public record MonthHistory(YearMonth month, List<HistoryCurrency> currencies) {}

    /** One currency of a history month. */
    public record HistoryCurrency(@Nullable String currency, AmountTotal settled) {}

    /**
     * One stored occurrence.
     *
     * @param carried it belongs to an earlier month and is shown because it is still open
     * @param payNow it is due or overdue and belongs to the month of today or earlier: it is in the settle queue
     * @param undated an open payment without a due date and a period: it belongs to no month and is listed only in
     *     the view of today's month, outside every month sum and the progress; {@code month} is null
     * @param dueInDays days from today to the due date, negative after it; null without a due date
     * @param serviceSettleMode how the service settles; null for a one-off payment
     * @param provider the data of the service; null for a one-off payment
     * @param method the settled method of a paid payment, otherwise the chosen or the default one
     */
    public record Row(
            PaymentOccurrence occurrence,
            String title,
            @Nullable ServiceLink service,
            @Nullable SettleMode serviceSettleMode,
            @Nullable ProviderDetails provider,
            boolean overdue,
            OccurrenceBucket bucket,
            boolean carried,
            boolean payNow,
            boolean undated,
            @Nullable Integer dueInDays,
            @Nullable YearMonth month,
            List<Tag> tags,
            @Nullable ServiceMethod method) {}

    /** A period that is not generated yet; it is computed from the rhythm and never stored. */
    public record Projection(
            ServiceLink service,
            SettleMode serviceSettleMode,
            ProviderDetails provider,
            LocalDate period,
            @Nullable LocalDate dueDate,
            @Nullable BigDecimal amount,
            @Nullable String currency,
            @Nullable Integer dueInDays,
            List<Tag> tags,
            @Nullable ServiceMethod method) {}
}
