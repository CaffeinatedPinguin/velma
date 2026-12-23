package dev.velma.payments.domain;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.OptionalInt;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * Dates and deduplication keys of payment reminders. A key is {@code KIND:} + object + date and is
 * the same whether or not the occurrence exists yet, so a {@code DUE_SOON} planned from the schedule
 * before the period is materialized is never duplicated afterwards:
 *
 * <ul>
 *   <li>{@code DUE_SOON:svc:<serviceId>:<periodDate>:<dueDate>} for a period of a service; the
 *       original period date stays in the key, so two periods moved to the same due date stay apart;
 *   <li>{@code DUE_SOON:occ:<occurrenceId>:<dueDate>} for an occurrence outside the schedule;
 *   <li>{@code MISSING_INVOICE:svc:<serviceId>:<YYYY-MM>};
 *   <li>{@code SERVICE_END:svc:<serviceId>:<endDate>};
 *   <li>{@code CARD_EXPIRY:mtd:<methodId>:<expiry>};
 *   <li>{@code USER_SNOOZE:occ:<occurrenceId>:<date>}.
 * </ul>
 *
 * A reminder goes out at midnight of its send date in the zone of the person ({@link PlannedReminder#sendAt}).
 * N = 0 means the day itself. The horizon applies to the send date, not to the due date.
 */
public final class ReminderPolicy {

    private static final String SERVICE = "svc";

    private static final String OCCURRENCE = "occ";

    private static final String METHOD = "mtd";

    private ReminderPolicy() {}

    /**
     * The N of a kind for a service or a method: empty (do not create) when the override is
     * {@code OFF}, or {@code INHERIT} with the kind disabled for the person; the override days for
     * {@code CUSTOM}; the days of the person otherwise.
     */
    public static OptionalInt resolveDays(ReminderSetting person, ReminderOverride override) {
        return switch (override.mode()) {
            case OFF -> OptionalInt.empty();
            case CUSTOM -> OptionalInt.of(customDays(override));
            case INHERIT -> person.enabled() ? OptionalInt.of(person.days()) : OptionalInt.empty();
        };
    }

    /** {@code DUE_SOON} of a period of a service: {@code dueDate - days}. */
    public static PlannedReminder dueSoon(UUID serviceId, LocalDate periodDate, LocalDate dueDate, int days) {
        String key = dueSoonPeriodPrefix(serviceId, periodDate) + dueDate;
        return new PlannedReminder(ReminderKind.DUE_SOON, key, dueDate.minusDays(days));
    }

    /** {@code DUE_SOON} of an occurrence outside the schedule (one-off or additional): {@code dueDate - days}. */
    public static PlannedReminder dueSoonOffSchedule(UUID occurrenceId, LocalDate dueDate, int days) {
        String key = occurrencePrefix(ReminderKind.DUE_SOON, occurrenceId) + dueDate;
        return new PlannedReminder(ReminderKind.DUE_SOON, key, dueDate.minusDays(days));
    }

    /** {@code MISSING_INVOICE}: the first day of the month of the period plus {@code days}. */
    public static PlannedReminder missingInvoice(UUID serviceId, LocalDate periodDate, int days) {
        YearMonth month = YearMonth.from(periodDate);
        String key = servicePrefix(ReminderKind.MISSING_INVOICE, serviceId) + month;
        LocalDate sendDate = month.atDay(1).plusDays(days);

        return new PlannedReminder(ReminderKind.MISSING_INVOICE, key, sendDate);
    }

    /** {@code SERVICE_END}: {@code endDate - days}. */
    public static PlannedReminder serviceEnd(UUID serviceId, LocalDate endDate, int days) {
        String key = servicePrefix(ReminderKind.SERVICE_END, serviceId) + endDate;
        return new PlannedReminder(ReminderKind.SERVICE_END, key, endDate.minusDays(days));
    }

    /** {@code CARD_EXPIRY}: {@code expiry - days}, where {@code expiry} is the last day of validity as stored. */
    public static PlannedReminder cardExpiry(UUID methodId, LocalDate expiry, int days) {
        String key = cardExpiryPrefix(methodId) + expiry;
        return new PlannedReminder(ReminderKind.CARD_EXPIRY, key, expiry.minusDays(days));
    }

    /** "Remind me later": on {@code date}. */
    public static PlannedReminder snooze(UUID occurrenceId, LocalDate date) {
        String key = occurrencePrefix(ReminderKind.USER_SNOOZE, occurrenceId) + date;
        return new PlannedReminder(ReminderKind.USER_SNOOZE, key, date);
    }

    /** Whether the send date lies within the horizon of the window (it may lie in the past). */
    public static boolean isWithinHorizon(PlannedReminder reminder, ReminderWindow window) {
        return !reminder.sendDate().isAfter(window.lastSendDate());
    }

    /**
     * The {@code DUE_SOON} reminders of a {@code FIXED_DAY} schedule whose send date is within the
     * horizon, planned from the period arithmetic without any stored occurrence. A period counts when
     * its due date is today or later, not before {@code effectiveFrom} and not after the end date; a
     * due date of 100 days away with N = 90 plans a send date 10 days away. A {@code UNTIL_INVOICE}
     * schedule has no due date and plans nothing.
     */
    public static List<PlannedReminder> dueSoonFromSchedule(
            ScheduleRule rule, UUID serviceId, @Nullable LocalDate endDate, ReminderWindow window) {
        if (!rule.variant().hasDueDate()) {
            return List.of();
        }

        LocalDate from = rule.effectiveFrom().isAfter(window.today()) ? rule.effectiveFrom() : window.today();
        LocalDate to = window.lastSendDate().plusDays(window.days());
        if (endDate != null && endDate.isBefore(to)) {
            to = endDate;
        }

        return PaymentScheduleCalculator.periodsBetween(rule, from, to).stream()
                .map(period -> dueSoon(serviceId, period, period, window.days()))
                .toList();
    }

    /** The prefix of every key of a kind of a service ({@code DUE_SOON}, {@code MISSING_INVOICE}, {@code SERVICE_END}). */
    public static String servicePrefix(ReminderKind kind, UUID serviceId) {
        return kind + ":" + SERVICE + ":" + serviceId + ":";
    }

    /** The prefix of the {@code DUE_SOON} keys of one period of a service, whatever its due date. */
    public static String dueSoonPeriodPrefix(UUID serviceId, LocalDate periodDate) {
        return servicePrefix(ReminderKind.DUE_SOON, serviceId) + periodDate + ":";
    }

    /** The prefix of the keys of an occurrence ({@code DUE_SOON} off schedule, {@code USER_SNOOZE}). */
    public static String occurrencePrefix(ReminderKind kind, UUID occurrenceId) {
        return kind + ":" + OCCURRENCE + ":" + occurrenceId + ":";
    }

    /** The prefix of the keys of a kind of every occurrence outside the schedule of the person. */
    public static String offSchedulePrefix(ReminderKind kind) {
        return kind + ":" + OCCURRENCE + ":";
    }

    /** The prefix of the {@code CARD_EXPIRY} keys of a method. */
    public static String cardExpiryPrefix(UUID methodId) {
        return ReminderKind.CARD_EXPIRY + ":" + METHOD + ":" + methodId + ":";
    }

    private static int customDays(ReminderOverride override) {
        Integer days = override.days();
        if (days == null) {
            throw new IllegalStateException("CUSTOM without days");
        }

        return days;
    }
}
