package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentDashboardService;
import dev.velma.payments.PaymentFilter;
import dev.velma.payments.SettleMode;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the month view and the statistics of the authenticated person. */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentDashboardController {

    private final PaymentDashboardService dashboard;

    @GetPaymentDashboardOperation
    @GetMapping(path = PaymentPaths.DASHBOARD, produces = PaymentPaths.JSON)
    PaymentMonthResponse getDashboard(
            @Parameter(description = "The month, yyyy-MM; the month of today when missing", example = "2027-01")
                    @RequestParam(name = "month", required = false)
                    @Nullable
                    YearMonth month,
            @Parameter(description = "Tags a payment must all carry; repeat the parameter")
                    @RequestParam(name = "tagId", required = false)
                    @Nullable
                    List<UUID> tagIds,
            @Parameter(description = "The method of the payment")
                    @RequestParam(name = "methodId", required = false)
                    @Nullable
                    UUID methodId,
            @Parameter(description = "How the service settles")
                    @RequestParam(name = "settleMode", required = false)
                    @Nullable
                    SettleMode settleMode,
            CurrentUser user) {
        var filter = new PaymentFilter(tagIds == null ? List.of() : tagIds, methodId, settleMode);
        return PaymentMonthResponse.from(dashboard.dashboard(personIdOf(user), month, filter));
    }

    @GetPaymentStatisticsOperation
    @GetMapping(path = PaymentPaths.STATISTICS, produces = PaymentPaths.JSON)
    PaymentStatisticsResponse getStatistics(
            @Parameter(
                            description =
                                    "The first of six months, yyyy-MM; by default the window ends with the month of today",
                            example = "2026-07")
                    @RequestParam(name = "from", required = false)
                    @Nullable
                    YearMonth from,
            @Parameter(description = "Tags a payment must all carry; repeat the parameter")
                    @RequestParam(name = "tagId", required = false)
                    @Nullable
                    List<UUID> tagIds,
            @Parameter(description = "The method of the payment")
                    @RequestParam(name = "methodId", required = false)
                    @Nullable
                    UUID methodId,
            @Parameter(description = "How the service settles")
                    @RequestParam(name = "settleMode", required = false)
                    @Nullable
                    SettleMode settleMode,
            CurrentUser user) {
        var filter = new PaymentFilter(tagIds == null ? List.of() : tagIds, methodId, settleMode);
        return PaymentStatisticsResponse.from(dashboard.statistics(personIdOf(user), from, filter));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
