package dev.velma.payments.internal;

import dev.velma.payments.Dashboard;
import dev.velma.payments.domain.RunRateCalculator;
import dev.velma.payments.domain.RunRateItem;
import dev.velma.payments.domain.ServiceState;
import dev.velma.payments.domain.ServiceStatePolicy;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

/** The average monthly cost of the active services that pass the filter, per currency. */
final class RunRates {

    private RunRates() {}

    static List<Dashboard.CurrencyAmount> averageCost(ReadContext context, LocalDate today) {
        List<RunRateItem> items = context.allServices().stream()
                .filter(context::passes)
                .filter(service -> ServiceStatePolicy.state(service.getEndDate(), today) == ServiceState.ACTIVE)
                .filter(service -> service.getDefaultAmount() != null && service.getCurrency() != null)
                .map(RunRates::itemOf)
                .toList();

        return RunRateCalculator.monthlyCostPerCurrency(items).entrySet().stream()
                .map(entry -> new Dashboard.CurrencyAmount(entry.getKey(), entry.getValue()))
                .toList();
    }

    private static RunRateItem itemOf(PaymentServiceEntity service) {
        BigDecimal amount = Objects.requireNonNull(service.getDefaultAmount());
        String currency = Objects.requireNonNull(service.getCurrency());

        return new RunRateItem(amount, currency, service.getScheduleUnit(), service.getIntervalCount());
    }
}
