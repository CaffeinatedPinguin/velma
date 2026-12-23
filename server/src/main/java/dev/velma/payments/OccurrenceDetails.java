package dev.velma.payments;

import dev.velma.payments.domain.OccurrenceBucket;
import dev.velma.tags.Tag;
import java.time.YearMonth;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * An occurrence with everything its screen and the settle dialog show, so one request is enough.
 *
 * @param title the title of the occurrence, or the title of its service for a scheduled one
 * @param service the service, or {@code null} for a one-off payment
 * @param serviceSettleMode how the service settles (shown as "auto"); {@code null} for a one-off payment
 * @param provider the provider and transfer data of the service, or {@code null} for a one-off payment
 * @param overdue computed on the day of the request, never stored
 * @param bucket the dashboard group
 * @param dashboardMonth the month of the due date, otherwise of the period; {@code null} without either
 * @param tags the occurrence's own tags for a one-off payment, otherwise the tags of its service
 * @param suggestedMethod the method chosen on the occurrence, otherwise the default of the service
 * @param chosenMethod the method chosen while adding the payment
 * @param settledMethod the method the payment was settled with
 */
public record OccurrenceDetails(
        PaymentOccurrence occurrence,
        String title,
        @Nullable ServiceLink service,
        @Nullable SettleMode serviceSettleMode,
        @Nullable ProviderDetails provider,
        boolean overdue,
        OccurrenceBucket bucket,
        @Nullable YearMonth dashboardMonth,
        List<Tag> tags,
        @Nullable ServiceMethod suggestedMethod,
        @Nullable ServiceMethod chosenMethod,
        @Nullable ServiceMethod settledMethod) {}
