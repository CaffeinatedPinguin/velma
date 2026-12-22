package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ReminderOverrideTest {

    @Test
    void customNeedsDaysWithinTheRangeIncludingZero() {
        // given
        var zero = new ReminderOverride(ReminderMode.CUSTOM, 0);
        var max = new ReminderOverride(ReminderMode.CUSTOM, PaymentLimits.REMINDER_DAYS_MAX);
        var over = new ReminderOverride(ReminderMode.CUSTOM, PaymentLimits.REMINDER_DAYS_MAX + 1);
        var negative = new ReminderOverride(ReminderMode.CUSTOM, -1);
        var missing = new ReminderOverride(ReminderMode.CUSTOM, null);

        // when
        boolean zeroValid = zero.isConsistent();
        boolean maxValid = max.isConsistent();
        boolean overValid = over.isConsistent();
        boolean negativeValid = negative.isConsistent();
        boolean missingValid = missing.isConsistent();

        // then
        assertThat(zeroValid).isTrue();
        assertThat(maxValid).isTrue();
        assertThat(overValid).isFalse();
        assertThat(negativeValid).isFalse();
        assertThat(missingValid).isFalse();
    }

    @Test
    void inheritAndOffKeepNoDays() {
        // given
        var inherit = new ReminderOverride(ReminderMode.INHERIT, null);
        var off = new ReminderOverride(ReminderMode.OFF, null);
        var inheritWithDays = new ReminderOverride(ReminderMode.INHERIT, 3);
        var offWithDays = new ReminderOverride(ReminderMode.OFF, 0);

        // when
        boolean inheritValid = inherit.isConsistent();
        boolean offValid = off.isConsistent();
        boolean inheritWithDaysValid = inheritWithDays.isConsistent();
        boolean offWithDaysValid = offWithDays.isConsistent();

        // then
        assertThat(inheritValid).isTrue();
        assertThat(offValid).isTrue();
        assertThat(inheritWithDaysValid).isFalse();
        assertThat(offWithDaysValid).isFalse();
    }
}
